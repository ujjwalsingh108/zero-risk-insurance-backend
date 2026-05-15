import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  IntermediaryStatus,
  IntermediaryType,
  InsuranceBusinessClass,
  PolicyType,
  PolicyStatus,
  Prisma,
  TransferScope,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateIntermediaryCommissionRateDto } from './dto/create-commission-rate.dto';
import { CreateIntermediaryDto } from './dto/create-intermediary.dto';
import { CreateIntermediaryLicenseDocumentDto } from './dto/create-license-document.dto';
import { ExecutePortfolioTransferDto } from './dto/execute-portfolio-transfer.dto';
import { ListPortfolioPoliciesDto } from './dto/list-portfolio-policies.dto';
import { QueryCommissionHistoryDto } from './dto/query-commission-history.dto';
import { QueryIntermediariesDto } from './dto/query-intermediaries.dto';
import { QueryTransferAuditDto } from './dto/query-transfer-audit.dto';
import { UpdateIntermediaryStatusDto } from './dto/update-intermediary-status.dto';
import { UpdateIntermediaryDto } from './dto/update-intermediary.dto';

@Injectable()
export class IntermediariesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateIntermediaryDto, createdById: string) {
    const existing = await this.prisma.intermediary.findUnique({
      where: { code: dto.code },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(`Intermediary code "${dto.code}" already exists`);
    }

    if (dto.userId) {
      const user = await this.prisma.user.findUnique({
        where: { id: dto.userId },
        select: { id: true },
      });

      if (!user) {
        throw new NotFoundException('Linked user was not found');
      }
    }

    return this.prisma.intermediary.create({
      data: {
        code: dto.code,
        type: dto.type,
        status: dto.status ?? IntermediaryStatus.PENDING_APPROVAL,
        legalName: dto.legalName,
        displayName: dto.displayName,
        fscNumber: dto.fscNumber,
        registrationNumber: dto.registrationNumber,
        taxId: dto.taxId,
        contactEmail: dto.contactEmail,
        contactPhone: dto.contactPhone,
        region: dto.region,
        addressLine1: dto.addressLine1,
        addressLine2: dto.addressLine2,
        city: dto.city,
        country: dto.country,
        userId: dto.userId,
        metadata: dto.metadata as Prisma.InputJsonValue | undefined,
        createdById,
        activatedAt: dto.status === IntermediaryStatus.ACTIVE ? new Date() : null,
      },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, role: true } },
      },
    });
  }

  async findAll(query: QueryIntermediariesDto) {
    const where: Prisma.IntermediaryWhereInput = {
      type: query.type,
      status: query.status,
      region: query.region,
      ...(query.search
        ? {
            OR: [
              { code: { contains: query.search, mode: 'insensitive' } },
              { legalName: { contains: query.search, mode: 'insensitive' } },
              { displayName: { contains: query.search, mode: 'insensitive' } },
              { contactEmail: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return this.prisma.intermediary.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, role: true } },
        _count: {
          select: {
            commissionRates: true,
            policies: true,
            licenseDocuments: true,
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async findOne(id: string) {
    const intermediary = await this.prisma.intermediary.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, role: true } },
        _count: {
          select: {
            commissionRates: true,
            policies: true,
            licenseDocuments: true,
          },
        },
      },
    });

    if (!intermediary) {
      throw new NotFoundException('Intermediary not found');
    }

    return intermediary;
  }

  async update(id: string, dto: UpdateIntermediaryDto) {
    await this.findOne(id);

    if (dto.code) {
      const existing = await this.prisma.intermediary.findFirst({
        where: { code: dto.code, NOT: { id } },
        select: { id: true },
      });

      if (existing) {
        throw new ConflictException(`Intermediary code "${dto.code}" already exists`);
      }
    }

    const data: Prisma.IntermediaryUpdateInput = {
      code: dto.code,
      type: dto.type,
      status: dto.status,
      legalName: dto.legalName,
      displayName: dto.displayName,
      fscNumber: dto.fscNumber,
      registrationNumber: dto.registrationNumber,
      taxId: dto.taxId,
      contactEmail: dto.contactEmail,
      contactPhone: dto.contactPhone,
      region: dto.region,
      addressLine1: dto.addressLine1,
      addressLine2: dto.addressLine2,
      city: dto.city,
      country: dto.country,
      metadata: dto.metadata as Prisma.InputJsonValue | undefined,
      activatedAt:
        dto.status === IntermediaryStatus.ACTIVE ? new Date() : undefined,
    };

    if (dto.userId) {
      data.user = { connect: { id: dto.userId } };
    }

    return this.prisma.intermediary.update({
      where: { id },
      data,
    });
  }

  async updateStatus(id: string, dto: UpdateIntermediaryStatusDto) {
    await this.findOne(id);

    return this.prisma.intermediary.update({
      where: { id },
      data: {
        status: dto.status,
        activatedAt: dto.status === IntermediaryStatus.ACTIVE ? new Date() : null,
        metadata: dto.reason
          ? {
              statusReason: dto.reason,
            }
          : undefined,
      },
    });
  }

  async addLicense(
    intermediaryId: string,
    dto: CreateIntermediaryLicenseDocumentDto,
    uploadedById: string,
  ) {
    await this.findOne(intermediaryId);

    return this.prisma.intermediaryLicenseDocument.create({
      data: {
        intermediaryId,
        documentName: dto.documentName,
        documentType: dto.documentType,
        fileUrl: dto.fileUrl,
        issueDate: dto.issueDate ? new Date(dto.issueDate) : null,
        expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
        isVerified: dto.isVerified ?? false,
        uploadedById,
      },
      include: {
        uploadedBy: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    });
  }

  async listLicenses(intermediaryId: string) {
    await this.findOne(intermediaryId);

    return this.prisma.intermediaryLicenseDocument.findMany({
      where: { intermediaryId },
      include: {
        uploadedBy: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async createCommissionRate(
    intermediaryId: string,
    dto: CreateIntermediaryCommissionRateDto,
    createdById: string,
  ) {
    await this.findOne(intermediaryId);

    const effectiveDate = new Date(dto.effectiveDate);

    return this.prisma.$transaction(async (tx) => {
      await tx.intermediaryCommissionRate.updateMany({
        where: {
          intermediaryId,
          businessClass: dto.businessClass,
          isActive: true,
        },
        data: {
          isActive: false,
          deactivatedAt: new Date(),
          deactivatedReason: dto.deactivatedReason ?? 'Superseded by newer rate',
        },
      });

      return tx.intermediaryCommissionRate.create({
        data: {
          intermediaryId,
          businessClass: dto.businessClass,
          commissionPercent: new Prisma.Decimal(dto.commissionPercent),
          effectiveDate,
          createdById,
          isActive: true,
        },
        include: {
          createdBy: {
            select: { id: true, email: true, firstName: true, lastName: true },
          },
        },
      });
    });
  }

  async getActiveCommissionRates(intermediaryId: string) {
    await this.findOne(intermediaryId);

    return this.prisma.intermediaryCommissionRate.findMany({
      where: {
        intermediaryId,
        isActive: true,
      },
      orderBy: [{ businessClass: 'asc' }],
    });
  }

  async getCommissionHistory(
    intermediaryId: string,
    query: QueryCommissionHistoryDto,
  ) {
    await this.findOne(intermediaryId);

    return this.prisma.intermediaryCommissionRate.findMany({
      where: {
        intermediaryId,
        businessClass: query.businessClass,
      },
      include: {
        createdBy: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
      orderBy: [{ businessClass: 'asc' }, { effectiveDate: 'desc' }],
    });
  }

  async getPortfolioSummary(intermediaryId: string) {
    await this.findOne(intermediaryId);

    const [totals, byStatus] = await Promise.all([
      this.prisma.policy.aggregate({
        where: { intermediaryId },
        _count: { _all: true },
        _sum: {
          premiumAmount: true,
          coverageAmount: true,
        },
      }),
      this.prisma.policy.groupBy({
        by: ['status'],
        where: { intermediaryId },
        _count: { _all: true },
        _sum: {
          premiumAmount: true,
          coverageAmount: true,
        },
      }),
    ]);

    return {
      intermediaryId,
      totalPolicies: totals._count._all,
      totalGwp: totals._sum.premiumAmount ?? new Prisma.Decimal(0),
      totalExposure: totals._sum.coverageAmount ?? new Prisma.Decimal(0),
      statusBreakdown: byStatus,
    };
  }

  async listPortfolioPolicies(
    intermediaryId: string,
    query: ListPortfolioPoliciesDto,
  ) {
    await this.findOne(intermediaryId);

    return this.prisma.policy.findMany({
      where: {
        intermediaryId,
        status: query.status,
        ...(query.search
          ? {
              OR: [
                { policyNumber: { contains: query.search, mode: 'insensitive' } },
                { holder: { firstName: { contains: query.search, mode: 'insensitive' } } },
                { holder: { lastName: { contains: query.search, mode: 'insensitive' } } },
                { holder: { email: { contains: query.search, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        holder: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async executePortfolioTransfer(
    dto: ExecutePortfolioTransferDto,
    requestedById: string,
  ) {
    if (dto.sourceIntermediaryId === dto.targetIntermediaryId) {
      throw new BadRequestException('Source and target intermediary must be different');
    }

    await this.ensureIntermediariesExist(dto.sourceIntermediaryId, dto.targetIntermediaryId);

    const sourcePolicies = await this.prisma.policy.findMany({
      where: {
        id: { in: dto.policyIds },
        intermediaryId: dto.sourceIntermediaryId,
      },
      select: { id: true },
    });

    if (sourcePolicies.length !== dto.policyIds.length) {
      throw new BadRequestException(
        'One or more policies are not currently assigned to the source intermediary',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const transfer = await tx.intermediaryPortfolioTransfer.create({
        data: {
          sourceIntermediaryId: dto.sourceIntermediaryId,
          targetIntermediaryId: dto.targetIntermediaryId,
          transferScope: dto.transferScope,
          requestedById,
          notes: dto.notes,
        },
      });

      await tx.intermediaryPortfolioTransferItem.createMany({
        data: dto.policyIds.map((policyId) => ({
          transferId: transfer.id,
          policyId,
          clientRef: dto.clientReferences?.[policyId] ?? null,
        })),
      });

      await tx.policy.updateMany({
        where: {
          id: { in: dto.policyIds },
        },
        data: {
          intermediaryId: dto.targetIntermediaryId,
        },
      });

      const transferWithItems = await tx.intermediaryPortfolioTransfer.findUnique({
        where: { id: transfer.id },
        include: {
          sourceIntermediary: { select: { id: true, code: true, legalName: true } },
          targetIntermediary: { select: { id: true, code: true, legalName: true } },
          requestedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
          items: {
            include: { policy: { select: { id: true, policyNumber: true, status: true } } },
          },
        },
      });

      return {
        message: 'Portfolio transfer executed successfully',
        transfer: transferWithItems,
        itemsTransferred: dto.policyIds.length,
      };
    });
  }

  async listTransferAudits(query: QueryTransferAuditDto) {
    return this.prisma.intermediaryPortfolioTransfer.findMany({
      where: {
        sourceIntermediaryId: query.sourceIntermediaryId,
        targetIntermediaryId: query.targetIntermediaryId,
      },
      include: {
        sourceIntermediary: { select: { id: true, code: true, legalName: true } },
        targetIntermediary: { select: { id: true, code: true, legalName: true } },
        requestedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        items: {
          include: {
            policy: {
              select: { id: true, policyNumber: true, status: true, premiumAmount: true },
            },
          },
        },
      },
      orderBy: [{ executedAt: 'desc' }],
    });
  }

  async findTransferAudit(id: string) {
    const transfer = await this.prisma.intermediaryPortfolioTransfer.findUnique({
      where: { id },
      include: {
        sourceIntermediary: { select: { id: true, code: true, legalName: true } },
        targetIntermediary: { select: { id: true, code: true, legalName: true } },
        requestedBy: { select: { id: true, email: true, firstName: true, lastName: true } },
        items: {
          include: {
            policy: {
              select: {
                id: true,
                policyNumber: true,
                status: true,
                premiumAmount: true,
                coverageAmount: true,
              },
            },
          },
        },
      },
    });

    if (!transfer) {
      throw new NotFoundException('Transfer audit not found');
    }

    return transfer;
  }

  async getCommissionStatement(intermediaryId: string) {
    await this.findOne(intermediaryId);

    const [activeRates, portfolioSummary] = await Promise.all([
      this.getActiveCommissionRates(intermediaryId),
      this.getPortfolioSummary(intermediaryId),
    ]);

    const activeRateMap = new Map<InsuranceBusinessClass, number>(
      activeRates.map((r) => [r.businessClass, Number(r.commissionPercent)]),
    );

    const policies = await this.prisma.policy.findMany({
      where: {
        intermediaryId,
        status: {
          in: [PolicyStatus.ACTIVE, PolicyStatus.PENDING, PolicyStatus.EXPIRED],
        },
      },
      select: {
        id: true,
        policyNumber: true,
        type: true,
        premiumAmount: true,
        status: true,
      },
    });

    const statementRows = policies.map((policy) => {
      const mappedClass = this.mapPolicyTypeToBusinessClass(policy.type);
      const rate = activeRateMap.get(mappedClass) ?? 0;
      const premium = Number(policy.premiumAmount);
      const commissionAmount = (premium * rate) / 100;

      return {
        policyId: policy.id,
        policyNumber: policy.policyNumber,
        policyType: policy.type,
        businessClass: mappedClass,
        status: policy.status,
        premiumAmount: premium,
        appliedRatePercent: rate,
        estimatedCommissionAmount: Number(commissionAmount.toFixed(2)),
      };
    });

    const totalEstimatedCommission = statementRows.reduce(
      (sum, row) => sum + row.estimatedCommissionAmount,
      0,
    );

    return {
      intermediaryId,
      portfolioSummary,
      totalEstimatedCommission: Number(totalEstimatedCommission.toFixed(2)),
      rows: statementRows,
    };
  }

  private async ensureIntermediariesExist(sourceId: string, targetId: string) {
    const found = await this.prisma.intermediary.findMany({
      where: { id: { in: [sourceId, targetId] } },
      select: { id: true },
    });

    if (found.length !== 2) {
      throw new NotFoundException('Source or target intermediary not found');
    }
  }

  private mapPolicyTypeToBusinessClass(policyType: PolicyType): InsuranceBusinessClass {
    switch (policyType) {
      case 'AUTO':
        return InsuranceBusinessClass.MOTOR;
      case 'HOME':
        return InsuranceBusinessClass.PROPERTY;
      case 'LIFE':
        return InsuranceBusinessClass.COMMERCIAL;
      case 'HEALTH':
        return InsuranceBusinessClass.HEALTH;
      case 'COMMERCIAL':
        return InsuranceBusinessClass.COMMERCIAL;
      default:
        return InsuranceBusinessClass.COMMERCIAL;
    }
  }
}
