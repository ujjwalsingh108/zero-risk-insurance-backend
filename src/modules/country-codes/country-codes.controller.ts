import { Controller, Get, UseGuards } from '@nestjs/common';
import { CountryCodesService } from './country-codes.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AbacGuard } from '../../common/guards/abac.guard';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@Controller('country-codes')
@UseGuards(JwtAuthGuard, AbacGuard)
export class CountryCodesController {
  constructor(private readonly countryCodesService: CountryCodesService) {}

  @Get()
  @RequirePermission('COUNTRY_CODES', 'READ')
  findAll() {
    return this.countryCodesService.findAll();
  }
}