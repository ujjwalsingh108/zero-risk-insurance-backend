import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DocumentCategory } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateDocumentTypeDto } from './dto/update-document-type.dto';

@Injectable()
export class DocumentTypesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateDocumentTypeDto) {
    const existing = await this.prisma.documentType.findFirst({
      where: { name: dto.name, category: dto.category },
    });
    if (existing) {
      throw new ConflictException(
        `Document type "${dto.name}" in category "${dto.category}" already exists`,
      );
    }
    return this.prisma.documentType.create({
      data: {
        name: dto.name,
        category: dto.category,
        isMandatory: dto.isMandatory ?? false,
        requiresExpiry: dto.requiresExpiry ?? false,
      },
    });
  }

  async findAll(category?: DocumentCategory) {
    return this.prisma.documentType.findMany({
      where: category ? { category } : undefined,
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string) {
    const documentType = await this.prisma.documentType.findUnique({ where: { id } });
    if (!documentType) {
      throw new NotFoundException(`Document type "${id}" not found`);
    }
    return documentType;
  }

  async update(id: string, dto: UpdateDocumentTypeDto) {
    await this.findOne(id);
    return this.prisma.documentType.update({ where: { id }, data: dto });
  }

  async remove(id: string): Promise<{ message: string }> {
    await this.findOne(id);
    await this.prisma.documentType.delete({ where: { id } });
    return { message: `Document type "${id}" deleted successfully` };
  }
}
