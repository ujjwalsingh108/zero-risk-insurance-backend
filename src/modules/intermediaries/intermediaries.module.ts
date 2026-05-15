import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { IntermediariesController } from './intermediaries.controller';
import { IntermediariesService } from './intermediaries.service';

@Module({
  imports: [PrismaModule],
  controllers: [IntermediariesController],
  providers: [IntermediariesService],
  exports: [IntermediariesService],
})
export class IntermediariesModule {}
