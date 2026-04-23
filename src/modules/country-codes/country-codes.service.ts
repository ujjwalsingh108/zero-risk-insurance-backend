import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type CountryCodeOption = {
  label: string;
  value: string;
};

@Injectable()
export class CountryCodesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<CountryCodeOption[]> {
    return this.prisma.countryCode.findMany({
      select: {
        label: true,
        value: true,
      },
      orderBy: {
        label: 'asc',
      },
    });
  }
}