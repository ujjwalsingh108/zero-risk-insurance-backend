import { Global, Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { PermissionsController } from './permissions.controller';
import { PermissionsService } from './permissions.service';
import { AbacGuard } from '../../common/guards/abac.guard';

@Global()
@Module({
  imports: [PrismaModule],
  controllers: [PermissionsController],
  providers: [PermissionsService, AbacGuard],
  exports: [PermissionsService, AbacGuard],
})
export class PermissionsModule {}
