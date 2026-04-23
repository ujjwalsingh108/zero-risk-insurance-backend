import { Module } from '@nestjs/common';
import { CountryCodesController } from './country-codes.controller';
import { CountryCodesService } from './country-codes.service';

@Module({
  controllers: [CountryCodesController],
  providers: [CountryCodesService],
  exports: [CountryCodesService],
})
export class CountryCodesModule {}