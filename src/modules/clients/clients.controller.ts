import {
  BadRequestException,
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
} from '@nestjs/common';
import { ClientsService } from './clients.service';
import { CreateClientDto } from './dto/create-client.dto';
import { LinkKycDocumentDto } from './dto/link-kyc-document.dto';
import { QueryClientsDto } from './dto/query-clients.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Controller('clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  // POST /api/v1/clients
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateClientDto) {
    return this.clientsService.create(dto);
  }

  // GET /api/v1/clients?clientType=INDIVIDUAL&kycStatus=PENDING
  @Get()
  findAll(@Query() query: QueryClientsDto) {
    return this.clientsService.findAll(query);
  }

  // GET /api/v1/clients/:id
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.clientsService.findOne(id);
  }

  // PATCH /api/v1/clients/:id
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClientDto,
  ) {
    return this.clientsService.update(id, dto);
  }

  // DELETE /api/v1/clients/:id
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.clientsService.remove(id);
  }

  // POST /api/v1/clients/:clientId/kyc-records/:kycId/document-links
  @Post(':clientId/kyc-records/:kycId/document-links')
  @HttpCode(HttpStatus.CREATED)
  linkKycDocument(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('kycId', ParseUUIDPipe) kycId: string,
    @Body() dto: LinkKycDocumentDto,
  ) {
    if (!dto?.documentId) {
      throw new BadRequestException('documentId is required');
    }

    return this.clientsService.linkKycDocument(clientId, kycId, dto.documentId);
  }
}
