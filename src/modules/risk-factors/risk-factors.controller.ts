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
  UseGuards,
} from '@nestjs/common';
import { RiskFactorsService } from './risk-factors.service';
import { CreateRiskFactorDto } from './dto/create-risk-factor.dto';
import { UpdateRiskFactorDto } from './dto/update-risk-factor.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AbacGuard } from '../../common/guards/abac.guard';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@Controller('risk-factors')
@UseGuards(JwtAuthGuard, AbacGuard)
export class RiskFactorsController {
  constructor(private readonly riskFactorsService: RiskFactorsService) {}

  // POST /api/v1/risk-factors
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission('RISK_FACTORS', 'CREATE')
  create(@Body() dto: CreateRiskFactorDto) {
    return this.riskFactorsService.create(dto);
  }

  // GET /api/v1/risk-factors
  @Get()
  @RequirePermission('RISK_FACTORS', 'READ')
  findAll() {
    return this.riskFactorsService.findAll();
  }

  // GET /api/v1/risk-factors/:id
  @Get(':id')
  @RequirePermission('RISK_FACTORS', 'READ')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.riskFactorsService.findOne(id);
  }

  // PATCH /api/v1/risk-factors/:id
  @Patch(':id')
  @RequirePermission('RISK_FACTORS', 'UPDATE')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRiskFactorDto) {
    return this.riskFactorsService.update(id, dto);
  }

  // DELETE /api/v1/risk-factors/:id
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('RISK_FACTORS', 'DELETE')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.riskFactorsService.remove(id);
  }
}
