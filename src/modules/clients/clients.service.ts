import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import {
  ClientDocumentStatus,
  ClientType,
  DocumentCategory,
  DocumentReviewStatus,
  Prisma,
  UserRole,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { CreateClientDocumentDto } from './dto/create-client-document.dto';
import { CreateClientDto } from './dto/create-client.dto';
import { CreateDocumentAlertDto } from './dto/create-document-alert.dto';
import { CreateDocumentVerificationDto } from './dto/create-document-verification.dto';
import {
  CreateKycActionDto,
  KycActionDocumentStatus,
} from './dto/create-kyc-action.dto';
import { CreateKycRecordDto } from './dto/create-kyc-record.dto';
import { QueryClientsDto } from './dto/query-clients.dto';
import { UpdateClientDocumentDto } from './dto/update-client-document.dto';
import { UpdateClientDto } from './dto/update-client.dto';
import { UpdateClientWorkflowDto } from './dto/update-client-workflow.dto';
import { UpdateDocumentAlertDto } from './dto/update-document-alert.dto';
import { UpdateKycRecordDto } from './dto/update-kyc-record.dto';

const clientInclude = {
  individualDetails: true,
  corporateDetails: true,
  addresses: true,
  contacts: {
    orderBy: { isPrimary: 'desc' },
  },
  relationships: true,
  agentAssignments: {
    orderBy: { assignedAt: 'desc' },
  },
  kycRecords: {
    include: {
      documents: true,
      documentLinks: {
        include: {
          document: true,
        },
      },
    },
  },
  riskAssessments: {
    orderBy: { assessedAt: 'desc' },
  },
  riskFactorValues: {
    include: {
      riskFactor: true,
    },
  },
  documents: {
    include: {
      verifications: true,
      alerts: true,
      kycLinks: true,
    },
    orderBy: { createdAt: 'desc' },
  },
  assignedAgent: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
    },
  },
} satisfies Prisma.ClientInclude;

type ClientWithRelations = Prisma.ClientGetPayload<{
  include: typeof clientInclude;
}>;

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  private assertClientTypeDetails(dto: {
    clientType?: ClientType;
    individualDetails?: unknown;
    corporateDetails?: unknown;
  }): void {
    if (dto.clientType === ClientType.INDIVIDUAL && dto.corporateDetails) {
      throw new BadRequestException('corporateDetails cannot be set for INDIVIDUAL clients');
    }

    if (dto.clientType === ClientType.CORPORATE && dto.individualDetails) {
      throw new BadRequestException('individualDetails cannot be set for CORPORATE clients');
    }
  }

  private toDate(value?: string): Date | undefined {
    return value ? new Date(value) : undefined;
  }

  private assertWorkflowAccess(user: AuthenticatedUser): void {
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.AGENT) {
      throw new ForbiddenException('Only ADMIN or AGENT users can perform this action');
    }
  }

  private mapKycActionDocumentStatus(
    status?: KycActionDocumentStatus,
  ): ClientDocumentStatus {
    switch (status) {
      case KycActionDocumentStatus.VERIFIED:
        return ClientDocumentStatus.ACTIVE;
      case KycActionDocumentStatus.REJECTED:
        return ClientDocumentStatus.REJECTED;
      case KycActionDocumentStatus.PENDING:
      default:
        return ClientDocumentStatus.PENDING;
    }
  }

  private mapKycActionVerificationStatus(
    status?: KycActionDocumentStatus,
  ): DocumentReviewStatus {
    switch (status) {
      case KycActionDocumentStatus.VERIFIED:
        return DocumentReviewStatus.APPROVED;
      case KycActionDocumentStatus.REJECTED:
        return DocumentReviewStatus.REJECTED;
      case KycActionDocumentStatus.PENDING:
      default:
        return DocumentReviewStatus.PENDING;
    }
  }

  private assertKycDocumentTypeAllowed(clientType: ClientType, documentType: string): void {
    const normalized = documentType.trim().toLowerCase();
    const allowedByClientType: Record<ClientType, string[]> = {
      [ClientType.INDIVIDUAL]: ['nic', 'passport', 'driving_license'],
      [ClientType.CORPORATE]: [
        'brn_certificate',
        'vat_certificate',
        'moa',
        'shareholder_register',
      ],
    };

    if (!allowedByClientType[clientType].includes(normalized)) {
      throw new BadRequestException(
        `documentType "${documentType}" is not valid for ${clientType} clients`,
      );
    }
  }

  private buildCreateData(dto: CreateClientDto): Prisma.ClientCreateInput {
    return {
      clientType: dto.clientType,
      individualDetails: dto.individualDetails
        ? {
            create: {
              ...dto.individualDetails,
              dob: this.toDate(dto.individualDetails.dob),
              licenseExpiry: this.toDate(dto.individualDetails.licenseExpiry),
            },
          }
        : undefined,

      corporateDetails: dto.corporateDetails
        ? {
            create: {
              ...dto.corporateDetails,
              incorporationDate: this.toDate(dto.corporateDetails.incorporationDate),
            },
          }
        : undefined,

      addresses: dto.addresses?.length
        ? {
            create: dto.addresses,
          }
        : undefined,

      contacts: dto.contacts?.length
        ? {
            create: dto.contacts.map((contact) => ({
              ...contact,
              email: contact.email?.toLowerCase().trim(),
            })),
          }
        : undefined,

      relationships: dto.relationships?.length
        ? {
            create: dto.relationships.map((relationship) => ({
              ...relationship,
              email: relationship.email?.toLowerCase().trim(),
            })),
          }
        : undefined,
    };
  }

  private buildUpdateData(dto: UpdateClientDto): Prisma.ClientUpdateInput {
    const data: Prisma.ClientUpdateInput = {
      clientType: dto.clientType,
    };

    if (dto.individualDetails) {
      data.individualDetails = {
        upsert: {
          create: {
            ...dto.individualDetails,
            dob: this.toDate(dto.individualDetails.dob),
            licenseExpiry: this.toDate(dto.individualDetails.licenseExpiry),
          },
          update: {
            ...dto.individualDetails,
            dob: this.toDate(dto.individualDetails.dob),
            licenseExpiry: this.toDate(dto.individualDetails.licenseExpiry),
          },
        },
      };
    }

    if (dto.corporateDetails) {
      data.corporateDetails = {
        upsert: {
          create: {
            ...dto.corporateDetails,
            incorporationDate: this.toDate(dto.corporateDetails.incorporationDate),
          },
          update: {
            ...dto.corporateDetails,
            incorporationDate: this.toDate(dto.corporateDetails.incorporationDate),
          },
        },
      };
    }

    if (dto.addresses && dto.addresses.length > 0) {
      data.addresses = {
        deleteMany: {},
        create: dto.addresses,
      };
    }

    if (dto.contacts && dto.contacts.length > 0) {
      data.contacts = {
        deleteMany: {},
        create: dto.contacts.map((contact) => ({
          ...contact,
          email: contact.email?.toLowerCase().trim(),
        })),
      };
    }

    if (dto.relationships && dto.relationships.length > 0) {
      data.relationships = {
        deleteMany: {},
        create: dto.relationships.map((relationship) => ({
          ...relationship,
          email: relationship.email?.toLowerCase().trim(),
        })),
      };
    }

    return data;
  }

  async create(dto: CreateClientDto): Promise<ClientWithRelations> {
    this.assertClientTypeDetails(dto);

    const created = await this.prisma.client.create({
      data: this.buildCreateData(dto),
      include: clientInclude,
    });

    return created;
  }

  async findAll(query: QueryClientsDto): Promise<ClientWithRelations[]> {
    const where: Prisma.ClientWhereInput = {
      clientType: query.clientType,
      status: query.status,
      riskLevel: query.riskLevel,
      assignedAgentId: query.assignedAgentId,
      organizationId: query.organizationId,
    };

    return this.prisma.client.findMany({
      where,
      include: clientInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string): Promise<ClientWithRelations> {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: clientInclude,
    });

    if (!client) {
      throw new NotFoundException(`Client with id "${id}" not found`);
    }

    return client;
  }

  async update(id: string, dto: UpdateClientDto): Promise<ClientWithRelations> {
    const existing = await this.findOne(id);
    this.assertClientTypeDetails({
      clientType: dto.clientType ?? existing.clientType,
      individualDetails: dto.individualDetails,
      corporateDetails: dto.corporateDetails,
    });

    const updated = await this.prisma.client.update({
      where: { id },
      data: this.buildUpdateData(dto),
      include: clientInclude,
    });

    return updated;
  }

  async updateWorkflow(
    clientId: string,
    dto: UpdateClientWorkflowDto,
    user: AuthenticatedUser,
  ): Promise<ClientWithRelations> {
    this.assertWorkflowAccess(user);
    await this.findOne(clientId);

    await this.prisma.$transaction(async (tx) => {
      await tx.client.update({
        where: { id: clientId },
        data: {
          status: dto.status,
          source: dto.source,
          organizationId: dto.organizationId,
          riskScore: dto.riskScore,
          riskLevel: dto.riskLevel,
          assignedAgent: dto.assignedAgentId
            ? { connect: { id: dto.assignedAgentId } }
            : dto.assignedAgentId === null
              ? { disconnect: true }
              : undefined,
        },
      });

      if (dto.riskFactorValues) {
        await tx.clientRiskFactorValue.deleteMany({ where: { clientId } });
        if (dto.riskFactorValues.length > 0) {
          await tx.clientRiskFactorValue.createMany({
            data: dto.riskFactorValues.map((riskFactorValue) => ({
              clientId,
              riskFactorId: riskFactorValue.riskFactorId,
              value: riskFactorValue.value,
              score: riskFactorValue.score,
            })),
          });
        }
      }

      if (dto.riskAssessments) {
        await tx.riskAssessment.deleteMany({ where: { clientId } });
        if (dto.riskAssessments.length > 0) {
          await tx.riskAssessment.createMany({
            data: dto.riskAssessments.map((riskAssessment) => ({
              clientId,
              score: riskAssessment.score,
              riskLevel: riskAssessment.riskLevel,
              assessedAt: new Date(riskAssessment.assessedAt),
              assessedBy: riskAssessment.assessedBy,
            })),
          });
        }
      }

      if (dto.agentAssignments) {
        await tx.clientAgentAssignment.deleteMany({ where: { clientId } });
        if (dto.agentAssignments.length > 0) {
          await tx.clientAgentAssignment.createMany({
            data: dto.agentAssignments.map((agentAssignment) => ({
              clientId,
              agentId: agentAssignment.agentId,
              assignedAt: new Date(agentAssignment.assignedAt),
              isActive: agentAssignment.isActive,
            })),
          });
        }
      }

      await tx.clientWorkflowAuditLog.create({
        data: {
          clientId,
          changedBy: user.sub,
          changedByRole: user.role,
          action: 'WORKFLOW_UPDATED',
          changes: dto as unknown as Prisma.InputJsonValue,
        },
      });
    });

    return this.findOne(clientId);
  }

  async createKycAction(
    clientId: string,
    dto: CreateKycActionDto,
    user: AuthenticatedUser,
  ): Promise<{ kycRecord: unknown; documentsCreated: number; client: ClientWithRelations }> {
    this.assertWorkflowAccess(user);

    const result = await this.prisma.$transaction(async (tx) => {
      const client = await tx.client.findUnique({
        where: { id: clientId },
        select: { id: true, clientType: true },
      });

      if (!client) {
        throw new NotFoundException(`Client with id "${clientId}" not found`);
      }

      const kycRecord = await tx.kycRecord.create({
        data: {
          clientId,
          status: dto.status,
          riskFlag: dto.riskFlag,
          remarks: dto.remarks,
          verifiedBy: user.sub,
          verifiedAt: new Date(),
        },
        include: this.kycInclude,
      });

      let documentsCreated = 0;

      if (dto.documents && dto.documents.length > 0) {
        for (const document of dto.documents) {
          this.assertKycDocumentTypeAllowed(client.clientType, document.documentType);

          const createdDocument = await tx.clientDocument.create({
            data: {
              clientId,
              documentType: document.documentType,
              category: DocumentCategory.KYC,
              fileName: document.fileName ?? `${document.documentType}-${Date.now()}`,
              fileUrl: document.fileUrl,
              mimeType: document.mimeType,
              fileSize: document.fileSize,
              issueDate: this.toDate(document.issueDate),
              expiryDate: this.toDate(document.expiryDate),
              status: this.mapKycActionDocumentStatus(document.status),
              isVerified:
                document.isVerified ?? document.status === KycActionDocumentStatus.VERIFIED,
              uploadedBy: document.uploadedBy ?? user.sub,
              verifications: document.verifications?.length
                ? {
                    create: document.verifications.map((verification) => ({
                      status: this.mapKycActionVerificationStatus(verification.status),
                      verifiedBy: user.sub,
                      verifiedAt: new Date(),
                      remarks: verification.remarks,
                    })),
                  }
                : undefined,
            },
            select: { id: true },
          });

          await tx.kycDocumentLink.create({
            data: {
              kycId: kycRecord.id,
              documentId: createdDocument.id,
            },
          });

          documentsCreated += 1;
        }
      }

      return {
        kycRecord,
        documentsCreated,
      };
    });

    const client = await this.findOne(clientId);

    return {
      kycRecord: result.kycRecord,
      documentsCreated: result.documentsCreated,
      client,
    };
  }

  async linkKycDocument(
    clientId: string,
    kycId: string,
    documentId: string,
  ): Promise<{ message: string; linkId: string }> {
    const kyc = await this.prisma.kycRecord.findUnique({
      where: { id: kycId },
      select: { id: true, clientId: true },
    });

    if (!kyc || kyc.clientId !== clientId) {
      throw new NotFoundException(
        `KYC record "${kycId}" was not found for client "${clientId}"`,
      );
    }

    const document = await this.prisma.clientDocument.findUnique({
      where: { id: documentId },
      select: { id: true, clientId: true },
    });

    if (!document || document.clientId !== clientId) {
      throw new NotFoundException(
        `Document "${documentId}" was not found for client "${clientId}"`,
      );
    }

    const existingLink = await this.prisma.kycDocumentLink.findUnique({
      where: {
        kycId_documentId: {
          kycId,
          documentId,
        },
      },
      select: { id: true },
    });

    if (existingLink) {
      throw new ConflictException('This document is already linked to the KYC record');
    }

    const link = await this.prisma.kycDocumentLink.create({
      data: {
        kyc: { connect: { id: kycId } },
        document: { connect: { id: documentId } },
      },
      select: { id: true },
    });

    return {
      message: 'Document linked to KYC record successfully',
      linkId: link.id,
    };
  }

  async remove(id: string): Promise<{ message: string }> {
    await this.findOne(id);

    await this.prisma.client.delete({ where: { id } });

    return { message: `Client "${id}" deleted successfully` };
  }

  // ── KYC Records sub-resource ──────────────────────────────────────────────

  private kycInclude = {
    documents: true,
    documentLinks: { include: { document: true } },
  } as const;

  async addKycRecord(clientId: string, dto: CreateKycRecordDto) {
    await this.findOne(clientId);
    return this.prisma.kycRecord.create({
      data: {
        client: { connect: { id: clientId } },
        status: dto.status,
        riskFlag: dto.riskFlag,
        verifier: dto.verifiedBy ? { connect: { id: dto.verifiedBy } } : undefined,
        verifiedAt: dto.verifiedAt ? new Date(dto.verifiedAt) : undefined,
        remarks: dto.remarks,
      },
      include: this.kycInclude,
    });
  }

  async listKycRecords(clientId: string) {
    await this.findOne(clientId);
    return this.prisma.kycRecord.findMany({
      where: { clientId },
      include: this.kycInclude,
      orderBy: { id: 'desc' },
    });
  }

  async findOneKycRecord(clientId: string, kycId: string) {
    const kyc = await this.prisma.kycRecord.findUnique({
      where: { id: kycId },
      include: this.kycInclude,
    });
    if (!kyc || kyc.clientId !== clientId) {
      throw new NotFoundException(`KYC record "${kycId}" not found for client "${clientId}"`);
    }
    return kyc;
  }

  async updateKycRecord(clientId: string, kycId: string, dto: UpdateKycRecordDto) {
    await this.findOneKycRecord(clientId, kycId);
    return this.prisma.kycRecord.update({
      where: { id: kycId },
      data: {
        status: dto.status,
        riskFlag: dto.riskFlag,
        verifier: dto.verifiedBy ? { connect: { id: dto.verifiedBy } } : undefined,
        verifiedAt: dto.verifiedAt ? new Date(dto.verifiedAt) : undefined,
        remarks: dto.remarks,
      },
      include: this.kycInclude,
    });
  }

  async removeKycRecord(clientId: string, kycId: string): Promise<{ message: string }> {
    await this.findOneKycRecord(clientId, kycId);
    await this.prisma.kycRecord.delete({ where: { id: kycId } });
    return { message: `KYC record "${kycId}" deleted successfully` };
  }

  // ── Client Documents sub-resource ─────────────────────────────────────────

  private documentInclude = {
    verifications: true,
    alerts: true,
    kycLinks: true,
  } as const;

  async addDocument(clientId: string, dto: CreateClientDocumentDto) {
    await this.findOne(clientId);
    return this.prisma.clientDocument.create({
      data: {
        client: { connect: { id: clientId } },
        documentType: dto.documentType,
        category: dto.category,
        fileName: dto.fileName,
        fileUrl: dto.fileUrl,
        mimeType: dto.mimeType,
        fileSize: dto.fileSize,
        issueDate: dto.issueDate ? new Date(dto.issueDate) : undefined,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : undefined,
        status: dto.status,
        isVerified: dto.isVerified,
        uploader: dto.uploadedBy ? { connect: { id: dto.uploadedBy } } : undefined,
      },
      include: this.documentInclude,
    });
  }

  async listDocuments(clientId: string) {
    await this.findOne(clientId);
    return this.prisma.clientDocument.findMany({
      where: { clientId },
      include: this.documentInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneDocument(clientId: string, documentId: string) {
    const doc = await this.prisma.clientDocument.findUnique({
      where: { id: documentId },
      include: this.documentInclude,
    });
    if (!doc || doc.clientId !== clientId) {
      throw new NotFoundException(`Document "${documentId}" not found for client "${clientId}"`);
    }
    return doc;
  }

  async updateDocument(clientId: string, documentId: string, dto: UpdateClientDocumentDto) {
    await this.findOneDocument(clientId, documentId);
    return this.prisma.clientDocument.update({
      where: { id: documentId },
      data: {
        documentType: dto.documentType,
        category: dto.category,
        fileName: dto.fileName,
        fileUrl: dto.fileUrl,
        mimeType: dto.mimeType,
        fileSize: dto.fileSize,
        issueDate: dto.issueDate ? new Date(dto.issueDate) : undefined,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : undefined,
        status: dto.status,
        isVerified: dto.isVerified,
        uploader: dto.uploadedBy ? { connect: { id: dto.uploadedBy } } : undefined,
      },
      include: this.documentInclude,
    });
  }

  async removeDocument(clientId: string, documentId: string): Promise<{ message: string }> {
    await this.findOneDocument(clientId, documentId);
    await this.prisma.clientDocument.delete({ where: { id: documentId } });
    return { message: `Document "${documentId}" deleted successfully` };
  }

  // ── Document Verifications sub-resource ───────────────────────────────────

  async addVerification(
    clientId: string,
    documentId: string,
    dto: CreateDocumentVerificationDto,
  ) {
    await this.findOneDocument(clientId, documentId);
    return this.prisma.documentVerification.create({
      data: {
        document: { connect: { id: documentId } },
        status: dto.status,
        verifier: dto.verifiedBy ? { connect: { id: dto.verifiedBy } } : undefined,
        verifiedAt: dto.verifiedAt ? new Date(dto.verifiedAt) : undefined,
        remarks: dto.remarks,
      },
    });
  }

  async listVerifications(clientId: string, documentId: string) {
    await this.findOneDocument(clientId, documentId);
    return this.prisma.documentVerification.findMany({
      where: { documentId },
      orderBy: { verifiedAt: 'desc' },
    });
  }

  // ── Document Alerts sub-resource ──────────────────────────────────────────

  async addAlert(clientId: string, documentId: string, dto: CreateDocumentAlertDto) {
    await this.findOneDocument(clientId, documentId);
    return this.prisma.documentAlert.create({
      data: {
        document: { connect: { id: documentId } },
        alertType: dto.alertType,
        alertDate: new Date(dto.alertDate),
        isResolved: dto.isResolved ?? false,
      },
    });
  }

  async updateAlert(
    clientId: string,
    documentId: string,
    alertId: string,
    dto: UpdateDocumentAlertDto,
  ) {
    await this.findOneDocument(clientId, documentId);
    const alert = await this.prisma.documentAlert.findUnique({ where: { id: alertId } });
    if (!alert || alert.documentId !== documentId) {
      throw new NotFoundException(`Alert "${alertId}" not found for document "${documentId}"`);
    }
    return this.prisma.documentAlert.update({
      where: { id: alertId },
      data: { isResolved: dto.isResolved },
    });
  }
}
