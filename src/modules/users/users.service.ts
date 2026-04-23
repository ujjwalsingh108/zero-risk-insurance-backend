import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

// Omit the hash from any returned user object
type SafeUser = Omit<User, 'passwordHash' | 'refreshTokenHash'>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizePhone(phone?: string): string | undefined {
    return phone?.trim();
  }

  private async hashPassword(password: string): Promise<string> {
    const saltRounds = 12;
    return bcrypt.hash(password, saltRounds);
  }

  async verifyPassword(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
  }

  async findByIdWithPassword(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findByPhoneWithPassword(phone: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { phone: this.normalizePhone(phone) },
    });
  }

  async updatePasswordByIdentifier(params: {
    email?: string;
    phone?: string;
    newPassword: string;
  }): Promise<void> {
    const email = params.email?.toLowerCase().trim();
    const phone = this.normalizePhone(params.phone);

    if (!email && !phone) {
      throw new NotFoundException('User not found');
    }

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          email ? { email } : undefined,
          phone ? { phone } : undefined,
        ].filter(Boolean) as Prisma.UserWhereInput[],
      },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await this.hashPassword(params.newPassword),
        refreshTokenHash: null,
      },
    });
  }

  async updateRefreshTokenHash(
    userId: string,
    refreshTokenHash: string | null,
  ): Promise<void> {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash },
    });
  }

  private sanitize(user: User): SafeUser {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, refreshTokenHash, ...safe } = user;
    return safe;
  }

  async create(dto: CreateUserDto): Promise<SafeUser> {
    const checks: Prisma.UserWhereInput[] = [
      { email: dto.email.toLowerCase().trim() },
    ];

    const normalizedPhone = this.normalizePhone(dto.phone);
    if (normalizedPhone) {
      checks.push({ phone: normalizedPhone });
    }

    const existing = await this.prisma.user.findFirst({
      where: { OR: checks },
    });

    if (existing?.email === dto.email.toLowerCase().trim()) {
      throw new ConflictException(`Email "${dto.email}" is already registered`);
    }

    if (normalizedPhone && existing?.phone === normalizedPhone) {
      throw new ConflictException(`Phone "${dto.phone}" is already registered`);
    }

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase().trim(),
        phone: normalizedPhone,
        passwordHash: await this.hashPassword(dto.password),
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: dto.role,
      },
    });

    return this.sanitize(user);
  }

  async findAll(): Promise<SafeUser[]> {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return users.map(this.sanitize);
  }

  async findOne(id: string): Promise<SafeUser> {
    const user = await this.prisma.user.findUnique({ where: { id } });

    if (!user) {
      throw new NotFoundException(`User with id "${id}" not found`);
    }

    return this.sanitize(user);
  }

  async update(id: string, dto: UpdateUserDto): Promise<SafeUser> {
    await this.findOne(id); // ensures 404 if not found

    if (dto.email) {
      const conflict = await this.prisma.user.findFirst({
        where: { email: dto.email.toLowerCase().trim(), NOT: { id } },
      });
      if (conflict) {
        throw new ConflictException(`Email "${dto.email}" is already in use`);
      }
    }

    if (dto.phone) {
      const normalizedPhone = this.normalizePhone(dto.phone);
      const conflict = await this.prisma.user.findFirst({
        where: { phone: normalizedPhone, NOT: { id } },
      });
      if (conflict) {
        throw new ConflictException(`Phone "${dto.phone}" is already in use`);
      }
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...dto,
        email: dto.email ? dto.email.toLowerCase().trim() : undefined,
        phone: dto.phone ? this.normalizePhone(dto.phone) : undefined,
      },
    });

    return this.sanitize(user);
  }

  async remove(id: string): Promise<{ message: string }> {
    await this.findOne(id); // ensures 404 if not found

    await this.prisma.user.delete({ where: { id } });

    return { message: `User "${id}" deleted successfully` };
  }
}
