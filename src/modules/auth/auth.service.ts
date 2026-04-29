import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { OtpPurpose, User, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { OtpService } from './otp.service';

type SafeUser = Omit<User, 'passwordHash' | 'refreshTokenHash'>;

interface TokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly otpService: OtpService,
  ) {}

  async sendOtp(dto: SendOtpDto) {
    return this.otpService.sendOtp(dto);
  }

  async verifyOtp(dto: VerifyOtpDto) {
    return this.otpService.verifyOtp(dto);
  }

  async register(dto: RegisterDto) {
    void dto;
    throw new ForbiddenException(
      'Self-signup is disabled. Please contact an administrator for an invite.',
    );
  }

  async login(dto: LoginDto) {
    const normalizedEmail = dto.email.toLowerCase().trim();
    let user = await this.usersService.findByEmailWithPassword(normalizedEmail);
    const demoPassword = this.getDemoAdminPassword();
    const isDemoAdminLogin = this.shouldBootstrapDemoAdmin(normalizedEmail)
      && dto.password === demoPassword;

    if (!user && isDemoAdminLogin) {
      await this.usersService.create({
        email: normalizedEmail,
        password: demoPassword,
        firstName: this.getDemoAdminFirstName(),
        lastName: this.getDemoAdminLastName(),
        role: UserRole.ADMIN,
      });

      user = await this.usersService.findByEmailWithPassword(normalizedEmail);
    }

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password');
    }

    let valid = await this.usersService.verifyPassword(
      dto.password,
      user.passwordHash,
    );

    if (!valid && isDemoAdminLogin) {
      await this.usersService.updatePasswordByIdentifier({
        email: normalizedEmail,
        newPassword: demoPassword,
      });

      const updatedUser = await this.usersService.findByEmailWithPassword(normalizedEmail);
      if (updatedUser) {
        user = updatedUser;
        valid = await this.usersService.verifyPassword(dto.password, user.passwordHash);
      }
    }

    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, refreshTokenHash, ...safeUser } = user;
    return this.issueTokens(safeUser);
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    const verified = await this.otpService.consumeVerification(
      OtpPurpose.PASSWORD_RESET,
      {
        email: dto.email,
        phone: dto.phone,
      },
    );

    if (!verified) {
      throw new UnauthorizedException('OTP verification required for password reset');
    }

    await this.usersService.updatePasswordByIdentifier({
      email: dto.email,
      phone: dto.phone,
      newPassword: dto.newPassword,
    });

    return { message: 'Password reset successfully' };
  }

  async refresh(dto: RefreshTokenDto) {
    let payload: TokenPayload;

    try {
      payload = this.jwtService.verify<TokenPayload>(dto.refreshToken, {
        secret: this.getRefreshSecret(),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.usersService.findByIdWithPassword(payload.sub);

    if (!user || !user.isActive || !user.refreshTokenHash) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const refreshMatches = await bcrypt.compare(
      dto.refreshToken,
      user.refreshTokenHash,
    );

    if (!refreshMatches) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, refreshTokenHash, ...safeUser } = user;
    return this.issueTokens(safeUser);
  }

  async logout(userId: string): Promise<{ message: string }> {
    await this.usersService.updateRefreshTokenHash(userId, null);
    return { message: 'Logged out successfully' };
  }

  async me(userId: string): Promise<SafeUser> {
    return this.usersService.findOne(userId);
  }

  private async issueTokens(user: SafeUser) {
    const payload: TokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.getAccessSecret(),
      expiresIn: this.getAccessExpiresIn(),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.getRefreshSecret(),
      expiresIn: this.getRefreshExpiresIn(),
    });

    const refreshTokenHash = await bcrypt.hash(refreshToken, 12);
    await this.usersService.updateRefreshTokenHash(user.id, refreshTokenHash);

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      user,
    };
  }

  private getAccessSecret(): string {
    return (
      this.configService.get<string>('JWT_SECRET') ??
      'change_me_to_a_long_random_secret_in_production'
    );
  }

  private getRefreshSecret(): string {
    return (
      this.configService.get<string>('JWT_REFRESH_SECRET') ??
      'change_me_to_a_long_random_refresh_secret_in_production'
    );
  }

  private getAccessExpiresIn(): string {
    return this.configService.get<string>('JWT_EXPIRES_IN') ?? '15m';
  }

  private getRefreshExpiresIn(): string {
    return this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d';
  }

  private shouldBootstrapDemoAdmin(email: string): boolean {
    const environment = this.configService.get<string>('NODE_ENV') ?? 'development';

    if (environment === 'production') {
      return false;
    }

    return email === this.getDemoAdminEmail();
  }

  private getDemoAdminEmail(): string {
    return (this.configService.get<string>('DEMO_ADMIN_EMAIL') ?? 'admin@zerorisk.mu')
      .toLowerCase()
      .trim();
  }

  private getDemoAdminFirstName(): string {
    return this.configService.get<string>('DEMO_ADMIN_FIRST_NAME') ?? 'Demo';
  }

  private getDemoAdminLastName(): string {
    return this.configService.get<string>('DEMO_ADMIN_LAST_NAME') ?? 'Admin';
  }

  private getDemoAdminPassword(): string {
    return this.configService.get<string>('DEMO_ADMIN_PASSWORD') ?? 'Admin@123';
  }
}
