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
} from '@nestjs/common';
import { RiskFactorsService } from './risk-factors.service';
import { CreateRiskFactorDto } from './dto/create-risk-factor.dto';
import { UpdateRiskFactorDto } from './dto/update-risk-factor.dto';

@Controller('risk-factors')
export class RiskFactorsController {
  constructor(private readonly riskFactorsService: RiskFactorsService) {}

  // POST /api/v1/risk-factors
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateRiskFactorDto) {
    return this.riskFactorsService.create(dto);
  }

  // GET /api/v1/risk-factors
  @Get()
  findAll() {
    return this.riskFactorsService.findAll();
  }

  // GET /api/v1/risk-factors/:id
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.riskFactorsService.findOne(id);
  }

  // PATCH /api/v1/risk-factors/:id
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRiskFactorDto) {
    return this.riskFactorsService.update(id, dto);
  }

  // DELETE /api/v1/risk-factors/:id
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.riskFactorsService.remove(id);
  }
}
