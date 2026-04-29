import { Module } from '@nestjs/common';
import { RiskFactorsController } from './risk-factors.controller';
import { RiskFactorsService } from './risk-factors.service';

@Module({
  controllers: [RiskFactorsController],
  providers: [RiskFactorsService],
  exports: [RiskFactorsService],
})
export class RiskFactorsModule {}
