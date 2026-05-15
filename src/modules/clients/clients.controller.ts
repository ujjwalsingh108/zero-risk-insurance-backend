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
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { AbacGuard } from '../../common/guards/abac.guard';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ClientsService } from './clients.service';
import { CreateClientDocumentDto } from './dto/create-client-document.dto';
import { CreateClientDto } from './dto/create-client.dto';
import { CreateDocumentAlertDto } from './dto/create-document-alert.dto';
import { CreateDocumentVerificationDto } from './dto/create-document-verification.dto';
import { CreateKycActionDto } from './dto/create-kyc-action.dto';
import { CreateKycRecordDto } from './dto/create-kyc-record.dto';
import { LinkKycDocumentDto } from './dto/link-kyc-document.dto';
import { QueryClientsDto } from './dto/query-clients.dto';
import { UpdateClientDocumentDto } from './dto/update-client-document.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { UpdateClientWorkflowDto } from './dto/update-client-workflow.dto';
import { UpdateDocumentAlertDto } from './dto/update-document-alert.dto';
import { UpdateKycRecordDto } from './dto/update-kyc-record.dto';

@Controller('clients')
@UseGuards(JwtAuthGuard, AbacGuard)
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  // ── Core CRUD ─────────────────────────────────────────────────────────────

  // POST /api/v1/clients
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission('CLIENTS', 'CREATE')
  create(@Body() dto: CreateClientDto) {
    return this.clientsService.create(dto);
  }

  // GET /api/v1/clients?clientType=INDIVIDUAL&status=ACTIVE
  @Get()
  @RequirePermission('CLIENTS', 'READ')
  findAll(@Query() query: QueryClientsDto) {
    return this.clientsService.findAll(query);
  }

  // GET /api/v1/clients/:id
  @Get(':id')
  @RequirePermission('CLIENTS', 'READ')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.clientsService.findOne(id);
  }

  // PATCH /api/v1/clients/:id
  @Patch(':id')
  @RequirePermission('CLIENTS', 'UPDATE')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClientDto,
  ) {
    return this.clientsService.update(id, dto);
  }

  // PATCH /api/v1/clients/:clientId/workflow
  @Patch(':clientId/workflow')
  @RequirePermission('CLIENT_WORKFLOW', 'UPDATE')
  updateWorkflow(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Body() dto: UpdateClientWorkflowDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.clientsService.updateWorkflow(clientId, dto, user);
  }

  // POST /api/v1/clients/:clientId/kyc-actions
  @Post(':clientId/kyc-actions')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission('CLIENT_KYC', 'CREATE')
  createKycAction(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Body() dto: CreateKycActionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.clientsService.createKycAction(clientId, dto, user);
  }

  // DELETE /api/v1/clients/:id
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('CLIENTS', 'DELETE')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.clientsService.remove(id);
  }

  // ── KYC Records sub-resource ──────────────────────────────────────────────

  // POST /api/v1/clients/:clientId/kyc-records
  @Post(':clientId/kyc-records')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission('CLIENT_KYC', 'CREATE')
  addKycRecord(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Body() dto: CreateKycRecordDto,
  ) {
    return this.clientsService.addKycRecord(clientId, dto);
  }

  // GET /api/v1/clients/:clientId/kyc-records
  @Get(':clientId/kyc-records')
  @RequirePermission('CLIENT_KYC', 'READ')
  listKycRecords(@Param('clientId', ParseUUIDPipe) clientId: string) {
    return this.clientsService.listKycRecords(clientId);
  }

  // GET /api/v1/clients/:clientId/kyc-records/:kycId
  @Get(':clientId/kyc-records/:kycId')
  @RequirePermission('CLIENT_KYC', 'READ')
  findOneKycRecord(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('kycId', ParseUUIDPipe) kycId: string,
  ) {
    return this.clientsService.findOneKycRecord(clientId, kycId);
  }

  // PATCH /api/v1/clients/:clientId/kyc-records/:kycId
  @Patch(':clientId/kyc-records/:kycId')
  @RequirePermission('CLIENT_KYC', 'UPDATE')
  updateKycRecord(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('kycId', ParseUUIDPipe) kycId: string,
    @Body() dto: UpdateKycRecordDto,
  ) {
    return this.clientsService.updateKycRecord(clientId, kycId, dto);
  }

  // DELETE /api/v1/clients/:clientId/kyc-records/:kycId
  @Delete(':clientId/kyc-records/:kycId')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('CLIENT_KYC', 'DELETE')
  removeKycRecord(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('kycId', ParseUUIDPipe) kycId: string,
  ) {
    return this.clientsService.removeKycRecord(clientId, kycId);
  }

  // POST /api/v1/clients/:clientId/kyc-records/:kycId/document-links
  @Post(':clientId/kyc-records/:kycId/document-links')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission('CLIENT_KYC', 'UPDATE')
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

  // ── Client Documents sub-resource ─────────────────────────────────────────

  // POST /api/v1/clients/:clientId/documents
  @Post(':clientId/documents')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission('CLIENT_DOCUMENTS', 'CREATE')
  addDocument(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Body() dto: CreateClientDocumentDto,
  ) {
    return this.clientsService.addDocument(clientId, dto);
  }

  // GET /api/v1/clients/:clientId/documents
  @Get(':clientId/documents')
  @RequirePermission('CLIENT_DOCUMENTS', 'READ')
  listDocuments(@Param('clientId', ParseUUIDPipe) clientId: string) {
    return this.clientsService.listDocuments(clientId);
  }

  // GET /api/v1/clients/:clientId/documents/:documentId
  @Get(':clientId/documents/:documentId')
  @RequirePermission('CLIENT_DOCUMENTS', 'READ')
  findOneDocument(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ) {
    return this.clientsService.findOneDocument(clientId, documentId);
  }

  // PATCH /api/v1/clients/:clientId/documents/:documentId
  @Patch(':clientId/documents/:documentId')
  @RequirePermission('CLIENT_DOCUMENTS', 'UPDATE')
  updateDocument(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Body() dto: UpdateClientDocumentDto,
  ) {
    return this.clientsService.updateDocument(clientId, documentId, dto);
  }

  // DELETE /api/v1/clients/:clientId/documents/:documentId
  @Delete(':clientId/documents/:documentId')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('CLIENT_DOCUMENTS', 'DELETE')
  removeDocument(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ) {
    return this.clientsService.removeDocument(clientId, documentId);
  }

  // ── Document Verifications sub-resource ───────────────────────────────────

  // POST /api/v1/clients/:clientId/documents/:documentId/verifications
  @Post(':clientId/documents/:documentId/verifications')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission('CLIENT_DOCUMENTS', 'UPDATE')
  addVerification(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Body() dto: CreateDocumentVerificationDto,
  ) {
    return this.clientsService.addVerification(clientId, documentId, dto);
  }

  // GET /api/v1/clients/:clientId/documents/:documentId/verifications
  @Get(':clientId/documents/:documentId/verifications')
  @RequirePermission('CLIENT_DOCUMENTS', 'READ')
  listVerifications(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ) {
    return this.clientsService.listVerifications(clientId, documentId);
  }

  // ── Document Alerts sub-resource ──────────────────────────────────────────

  // POST /api/v1/clients/:clientId/documents/:documentId/alerts
  @Post(':clientId/documents/:documentId/alerts')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission('CLIENT_DOCUMENTS', 'UPDATE')
  addAlert(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Body() dto: CreateDocumentAlertDto,
  ) {
    return this.clientsService.addAlert(clientId, documentId, dto);
  }

  // PATCH /api/v1/clients/:clientId/documents/:documentId/alerts/:alertId
  @Patch(':clientId/documents/:documentId/alerts/:alertId')
  @RequirePermission('CLIENT_DOCUMENTS', 'UPDATE')
  updateAlert(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Param('alertId', ParseUUIDPipe) alertId: string,
    @Body() dto: UpdateDocumentAlertDto,
  ) {
    return this.clientsService.updateAlert(clientId, documentId, alertId, dto);
  }
}
