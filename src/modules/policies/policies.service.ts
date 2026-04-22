import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Policy, PolicyStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePolicyDto } from './dto/create-policy.dto';
import { UpdatePolicyDto } from './dto/update-policy.dto';

@Injectable()
export class PoliciesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePolicyDto): Promise<Policy> {
    const existing = await this.prisma.policy.findUnique({
      where: { policyNumber: dto.policyNumber },
    });

    if (existing) {
      throw new ConflictException(
        `Policy number "${dto.policyNumber}" already exists`,
      );
    }

    return this.prisma.policy.create({
      data: {
        policyNumber: dto.policyNumber,
        type: dto.type,
        premiumAmount: dto.premiumAmount,
        coverageAmount: dto.coverageAmount,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        holderId: dto.holderId,
        notes: dto.notes,
      },
      include: { holder: { select: { id: true, email: true, firstName: true, lastName: true } } },
    });
  }

  async findAll(status?: PolicyStatus): Promise<Policy[]> {
    return this.prisma.policy.findMany({
      where: status ? { status } : undefined,
      include: {
        holder: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string): Promise<Policy> {
    const policy = await this.prisma.policy.findUnique({
      where: { id },
      include: {
        holder: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    if (!policy) {
      throw new NotFoundException(`Policy with id "${id}" not found`);
    }

    return policy;
  }

  async update(id: string, dto: UpdatePolicyDto): Promise<Policy> {
    await this.findOne(id); // ensures 404 if not found

    return this.prisma.policy.update({
      where: { id },
      data: {
        ...dto,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      },
      include: {
        holder: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });
  }

  async remove(id: string): Promise<{ message: string }> {
    await this.findOne(id); // ensures 404 if not found

    await this.prisma.policy.delete({ where: { id } });

    return { message: `Policy "${id}" deleted successfully` };
  }
}
