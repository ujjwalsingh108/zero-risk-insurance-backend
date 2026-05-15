import {
  Body,
  Controller,
  Get,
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
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { AbacGuard } from '../../common/guards/abac.guard';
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
import { IntermediariesService } from './intermediaries.service';

@Controller('intermediaries')
@UseGuards(JwtAuthGuard, AbacGuard)
export class IntermediariesController {
  constructor(private readonly intermediariesService: IntermediariesService) {}

  @Post()
  @RequirePermission('INTERMEDIARIES', 'CREATE')
  create(
    @Body() dto: CreateIntermediaryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.intermediariesService.create(dto, user.sub);
  }

  @Get()
  @RequirePermission('INTERMEDIARIES', 'READ')
  findAll(@Query() query: QueryIntermediariesDto) {
    return this.intermediariesService.findAll(query);
  }

  @Get('transfers')
  @RequirePermission('PORTFOLIO_TRANSFERS', 'READ')
  listTransfers(@Query() query: QueryTransferAuditDto) {
    return this.intermediariesService.listTransferAudits(query);
  }

  @Get('transfers/:id')
  @RequirePermission('PORTFOLIO_TRANSFERS', 'READ')
  findTransfer(@Param('id', ParseUUIDPipe) id: string) {
    return this.intermediariesService.findTransferAudit(id);
  }

  @Post('transfers')
  @RequirePermission('PORTFOLIO_TRANSFERS', 'MANAGE')
  executeTransfer(
    @Body() dto: ExecutePortfolioTransferDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.intermediariesService.executePortfolioTransfer(dto, user.sub);
  }

  @Get(':id')
  @RequirePermission('INTERMEDIARIES', 'READ')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.intermediariesService.findOne(id);
  }

  @Patch(':id')
  @RequirePermission('INTERMEDIARIES', 'UPDATE')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateIntermediaryDto,
  ) {
    return this.intermediariesService.update(id, dto);
  }

  @Patch(':id/status')
  @RequirePermission('INTERMEDIARIES', 'UPDATE')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateIntermediaryStatusDto,
  ) {
    return this.intermediariesService.updateStatus(id, dto);
  }

  @Post(':id/licenses')
  @RequirePermission('INTERMEDIARIES', 'UPDATE')
  addLicense(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateIntermediaryLicenseDocumentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.intermediariesService.addLicense(id, dto, user.sub);
  }

  @Get(':id/licenses')
  @RequirePermission('INTERMEDIARIES', 'READ')
  listLicenses(@Param('id', ParseUUIDPipe) id: string) {
    return this.intermediariesService.listLicenses(id);
  }

  @Post(':id/commissions')
  @RequirePermission('COMMISSIONS', 'CREATE')
  createCommissionRate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateIntermediaryCommissionRateDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.intermediariesService.createCommissionRate(id, dto, user.sub);
  }

  @Get(':id/commissions/active')
  @RequirePermission('COMMISSIONS', 'READ')
  getActiveCommissions(@Param('id', ParseUUIDPipe) id: string) {
    return this.intermediariesService.getActiveCommissionRates(id);
  }

  @Get(':id/commissions/history')
  @RequirePermission('COMMISSIONS', 'READ')
  getCommissionHistory(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: QueryCommissionHistoryDto,
  ) {
    return this.intermediariesService.getCommissionHistory(id, query);
  }

  @Get(':id/portfolio/summary')
  @RequirePermission('REPORTS', 'READ')
  getPortfolioSummary(@Param('id', ParseUUIDPipe) id: string) {
    return this.intermediariesService.getPortfolioSummary(id);
  }

  @Get(':id/portfolio/policies')
  @RequirePermission('REPORTS', 'READ')
  listPortfolioPolicies(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ListPortfolioPoliciesDto,
  ) {
    return this.intermediariesService.listPortfolioPolicies(id, query);
  }

  @Get(':id/reports/commissions')
  @RequirePermission('REPORTS', 'READ')
  getCommissionStatement(@Param('id', ParseUUIDPipe) id: string) {
    return this.intermediariesService.getCommissionStatement(id);
  }
}
