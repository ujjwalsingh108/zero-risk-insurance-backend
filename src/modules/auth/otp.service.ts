import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OtpChannel, OtpPurpose } from '@prisma/client';
import { createHmac, randomInt } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

type OtpIdentifier = {
  email?: string;
  phone?: string;
};

@Injectable()
export class OtpService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async sendOtp(payload: { purpose: OtpPurpose; email?: string; phone?: string }) {
    const channel = this.getOtpChannel();
    const identifier = this.normalizeIdentifier(payload);

    if (channel === OtpChannel.SMS && !identifier.phone) {
      throw new BadRequestException('Phone is required for SMS OTP');
    }

    if (channel === OtpChannel.EMAIL && !identifier.email) {
      throw new BadRequestException('Email is required for email OTP');
    }

    await this.enforceOtpRateLimit(payload.purpose, identifier);

    const code = this.generateOtpCode();
    const expiresAt = new Date(Date.now() + this.getOtpTtlMinutes() * 60_000);

    await this.prisma.otpCode.create({
      data: {
        purpose: payload.purpose,
        channel,
        email: identifier.email,
        phone: identifier.phone,
        codeHash: this.hashOtp(payload.purpose, identifier, code),
        expiresAt,
        maxAttempts: this.getOtpMaxAttempts(),
      },
    });

    if (channel === OtpChannel.SMS) {
      await this.sendSmsOtp(identifier.phone as string, code, payload.purpose);
    } else {
      // Stub for EMAIL channel if you switch channel later.
      throw new BadRequestException('Email OTP channel is not configured in this implementation');
    }

    return {
      message: 'OTP sent successfully',
      purpose: payload.purpose,
      channel,
      expiresInSeconds: this.getOtpTtlMinutes() * 60,
    };
  }

  async verifyOtp(payload: {
    purpose: OtpPurpose;
    code: string;
    email?: string;
    phone?: string;
  }) {
    const identifier = this.normalizeIdentifier(payload);
    const now = new Date();

    const otp = await this.prisma.otpCode.findFirst({
      where: {
        purpose: payload.purpose,
        email: identifier.email,
        phone: identifier.phone,
        consumedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!otp) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    const computedHash = this.hashOtp(payload.purpose, identifier, payload.code);
    const nextAttempt = otp.attempts + 1;

    if (otp.codeHash !== computedHash) {
      await this.prisma.otpCode.update({
        where: { id: otp.id },
        data: {
          attempts: nextAttempt,
          consumedAt: nextAttempt >= otp.maxAttempts ? now : undefined,
        },
      });

      if (nextAttempt >= otp.maxAttempts) {
        throw new UnauthorizedException('OTP max attempts reached. Please request a new OTP');
      }

      throw new UnauthorizedException('Invalid OTP');
    }

    await this.prisma.$transaction([
      this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { consumedAt: now },
      }),
      this.prisma.otpVerification.create({
        data: {
          purpose: payload.purpose,
          email: identifier.email,
          phone: identifier.phone,
          expiresAt: new Date(Date.now() + this.getVerificationTtlMinutes() * 60_000),
        },
      }),
    ]);

    return {
      message: 'OTP verified successfully',
      purpose: payload.purpose,
    };
  }

  async consumeVerification(
    purpose: OtpPurpose,
    identifier: OtpIdentifier,
  ): Promise<boolean> {
    const normalized = this.normalizeIdentifier(identifier);
    const now = new Date();

    const verification = await this.prisma.otpVerification.findFirst({
      where: {
        purpose,
        email: normalized.email,
        phone: normalized.phone,
        consumedAt: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!verification) {
      return false;
    }

    await this.prisma.otpVerification.update({
      where: { id: verification.id },
      data: { consumedAt: now },
    });

    return true;
  }

  private normalizeIdentifier(identifier: OtpIdentifier): OtpIdentifier {
    return {
      email: identifier.email?.toLowerCase().trim(),
      phone: identifier.phone?.trim(),
    };
  }

  private getOtpChannel(): OtpChannel {
    const raw = this.configService.get<string>('OTP_CHANNEL')?.toUpperCase();
    return raw === OtpChannel.EMAIL ? OtpChannel.EMAIL : OtpChannel.SMS;
  }

  private getOtpTtlMinutes(): number {
    return Number(this.configService.get<string>('OTP_TTL_MINUTES') ?? '10');
  }

  private getVerificationTtlMinutes(): number {
    return Number(this.configService.get<string>('OTP_VERIFICATION_TTL_MINUTES') ?? '10');
  }

  private getOtpMaxAttempts(): number {
    return Number(this.configService.get<string>('OTP_MAX_ATTEMPTS') ?? '5');
  }

  private getOtpResendCooldownSeconds(): number {
    return Number(this.configService.get<string>('OTP_RESEND_COOLDOWN_SECONDS') ?? '60');
  }

  private getOtpMaxSendsPerHour(): number {
    return Number(this.configService.get<string>('OTP_MAX_SENDS_PER_HOUR') ?? '5');
  }

  private async enforceOtpRateLimit(
    purpose: OtpPurpose,
    identifier: OtpIdentifier,
  ): Promise<void> {
    const now = new Date();
    const cooldownFrom = new Date(now.getTime() - this.getOtpResendCooldownSeconds() * 1000);
    const hourFrom = new Date(now.getTime() - 60 * 60 * 1000);

    const latest = await this.prisma.otpCode.findFirst({
      where: {
        purpose,
        email: identifier.email,
        phone: identifier.phone,
      },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });

    if (latest && latest.createdAt > cooldownFrom) {
      throw new HttpException(
        'Please wait before requesting another OTP',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const sendsInHour = await this.prisma.otpCode.count({
      where: {
        purpose,
        email: identifier.email,
        phone: identifier.phone,
        createdAt: { gte: hourFrom },
      },
    });

    if (sendsInHour >= this.getOtpMaxSendsPerHour()) {
      throw new HttpException(
        'OTP request limit reached for this hour',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private generateOtpCode(): string {
    return String(randomInt(100000, 1000000));
  }

  private hashOtp(purpose: OtpPurpose, identifier: OtpIdentifier, code: string): string {
    const secret = this.configService.get<string>('OTP_SECRET') ?? 'change_me_otp_secret';
    const key = `${purpose}:${identifier.email ?? ''}:${identifier.phone ?? ''}:${code}`;

    return createHmac('sha256', secret).update(key).digest('hex');
  }

  private async sendSmsOtp(phone: string, code: string, purpose: OtpPurpose): Promise<void> {
    const apiKey = this.configService.get<string>('BREVO_API_KEY');
    const rawSender = this.configService.get<string>('BREVO_SMS_SENDER') ?? 'ZeroRisk';
    const sender = rawSender.replace(/[^a-zA-Z0-9]/g, '').slice(0, 11) || 'ZeroRisk';

    if (!apiKey) {
      throw new BadRequestException('BREVO_API_KEY is not configured');
    }

    const content = `Your Zero Risk Insurance OTP for ${purpose} is ${code}. It expires in ${this.getOtpTtlMinutes()} minutes.`;

    const response = await fetch('https://api.brevo.com/v3/transactionalSMS/sms', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        recipient: phone,
        content,
        type: 'transactional',
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new BadRequestException(`Failed to send OTP SMS via Brevo: ${text}`);
    }
  }
}
