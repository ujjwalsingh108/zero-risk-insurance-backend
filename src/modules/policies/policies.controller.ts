import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { PolicyStatus } from '@prisma/client';
import { PoliciesService } from './policies.service';
import { CreatePolicyDto } from './dto/create-policy.dto';
import { UpdatePolicyDto } from './dto/update-policy.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AbacGuard } from '../../common/guards/abac.guard';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';

@Controller('policies')
@UseGuards(JwtAuthGuard, AbacGuard)
export class PoliciesController {
  constructor(private readonly policiesService: PoliciesService) {}

  // POST /api/v1/policies
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermission('POLICIES', 'CREATE')
  create(@Body() dto: CreatePolicyDto) {
    return this.policiesService.create(dto);
  }

  // GET /api/v1/policies?status=ACTIVE
  @Get()
  @RequirePermission('POLICIES', 'READ')
  findAll(@Query('status') status?: PolicyStatus) {
    return this.policiesService.findAll(status);
  }

  // GET /api/v1/policies/:id
  @Get(':id')
  @RequirePermission('POLICIES', 'READ')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.policiesService.findOne(id);
  }

  // PATCH /api/v1/policies/:id
  @Patch(':id')
  @RequirePermission('POLICIES', 'UPDATE')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePolicyDto,
  ) {
    return this.policiesService.update(id, dto);
  }

  // DELETE /api/v1/policies/:id
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('POLICIES', 'DELETE')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.policiesService.remove(id);
  }
}
