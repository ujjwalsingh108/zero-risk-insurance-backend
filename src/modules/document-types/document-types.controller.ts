import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { IsEnum, IsOptional } from 'class-validator';
import { DocumentCategory } from '@prisma/client';
import { DocumentTypesService } from './document-types.service';
import { CreateDocumentTypeDto } from './dto/create-document-type.dto';
import { UpdateDocumentTypeDto } from './dto/update-document-type.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AbacGuard } from '../../common/guards/abac.guard';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

class QueryDocumentTypesDto {
  @IsEnum(DocumentCategory)
  @IsOptional()
  category?: DocumentCategory;
}

@Controller('document-types')
@UseGuards(JwtAuthGuard, AbacGuard)
export class DocumentTypesController {
  constructor(private readonly documentTypesService: DocumentTypesService) {}

  // POST /api/v1/document-types
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission('DOCUMENT_TYPES', 'CREATE')
  create(@Body() dto: CreateDocumentTypeDto) {
    return this.documentTypesService.create(dto);
  }

  // GET /api/v1/document-types?category=KYC
  @Get()
  @RequirePermission('DOCUMENT_TYPES', 'READ')
  findAll(@Query() query: QueryDocumentTypesDto) {
    return this.documentTypesService.findAll(query.category);
  }

  // GET /api/v1/document-types/:id
  @Get(':id')
  @RequirePermission('DOCUMENT_TYPES', 'READ')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.documentTypesService.findOne(id);
  }

  // PATCH /api/v1/document-types/:id
  @Patch(':id')
  @RequirePermission('DOCUMENT_TYPES', 'UPDATE')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDocumentTypeDto) {
    return this.documentTypesService.update(id, dto);
  }

  // DELETE /api/v1/document-types/:id
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('DOCUMENT_TYPES', 'DELETE')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.documentTypesService.remove(id);
  }
}
