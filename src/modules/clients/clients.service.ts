import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Client, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';
import { QueryClientsDto } from './dto/query-clients.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateClientDto): Promise<Client> {
    if (dto.email) {
      const existing = await this.prisma.client.findFirst({
        where: { email: dto.email.toLowerCase().trim() },
      });

      if (existing) {
        throw new ConflictException(`Client email "${dto.email}" already exists`);
      }
    }

    return this.prisma.client.create({
      data: {
        ...dto,
        email: dto.email ? dto.email.toLowerCase().trim() : undefined,
        businessRegistrationVerifiedAt: dto.businessRegistrationVerifiedAt
          ? new Date(dto.businessRegistrationVerifiedAt)
          : undefined,
      },
    });
  }

  async findAll(query: QueryClientsDto): Promise<Client[]> {
    const where: Prisma.ClientWhereInput = {
      clientType: query.clientType,
      kycStatus: query.kycStatus,
      riskRating: query.riskRating,
      isActive: query.isActive,
    };

    return this.prisma.client.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string): Promise<Client> {
    const client = await this.prisma.client.findUnique({ where: { id } });

    if (!client) {
      throw new NotFoundException(`Client with id "${id}" not found`);
    }

    return client;
  }

  async update(id: string, dto: UpdateClientDto): Promise<Client> {
    await this.findOne(id);

    if (dto.email) {
      const conflict = await this.prisma.client.findFirst({
        where: {
          email: dto.email.toLowerCase().trim(),
          NOT: { id },
        },
      });

      if (conflict) {
        throw new ConflictException(`Client email "${dto.email}" already exists`);
      }
    }

    return this.prisma.client.update({
      where: { id },
      data: {
        ...dto,
        email: dto.email ? dto.email.toLowerCase().trim() : undefined,
        businessRegistrationVerifiedAt: dto.businessRegistrationVerifiedAt
          ? new Date(dto.businessRegistrationVerifiedAt)
          : undefined,
      },
    });
  }

  async remove(id: string): Promise<{ message: string }> {
    await this.findOne(id);

    await this.prisma.client.delete({ where: { id } });

    return { message: `Client "${id}" deleted successfully` };
  }
}
