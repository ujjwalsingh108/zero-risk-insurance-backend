import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRiskFactorDto } from './dto/create-risk-factor.dto';
import { UpdateRiskFactorDto } from './dto/update-risk-factor.dto';

@Injectable()
export class RiskFactorsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateRiskFactorDto) {
    const existing = await this.prisma.riskFactor.findFirst({ where: { name: dto.name } });
    if (existing) {
      throw new ConflictException(`Risk factor "${dto.name}" already exists`);
    }
    return this.prisma.riskFactor.create({ data: { name: dto.name, weight: dto.weight } });
  }

  async findAll() {
    return this.prisma.riskFactor.findMany({ orderBy: { name: 'asc' } });
  }

  async findOne(id: string) {
    const riskFactor = await this.prisma.riskFactor.findUnique({ where: { id } });
    if (!riskFactor) {
      throw new NotFoundException(`Risk factor "${id}" not found`);
    }
    return riskFactor;
  }

  async update(id: string, dto: UpdateRiskFactorDto) {
    await this.findOne(id);
    if (dto.name) {
      const conflict = await this.prisma.riskFactor.findFirst({
        where: { name: dto.name, NOT: { id } },
      });
      if (conflict) {
        throw new ConflictException(`Risk factor "${dto.name}" already exists`);
      }
    }
    return this.prisma.riskFactor.update({ where: { id }, data: dto });
  }

  async remove(id: string): Promise<{ message: string }> {
    await this.findOne(id);
    await this.prisma.riskFactor.delete({ where: { id } });
    return { message: `Risk factor "${id}" deleted successfully` };
  }
}
