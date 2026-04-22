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
} from '@nestjs/common';
import { PolicyStatus } from '@prisma/client';
import { PoliciesService } from './policies.service';
import { CreatePolicyDto } from './dto/create-policy.dto';
import { UpdatePolicyDto } from './dto/update-policy.dto';

@Controller('policies')
export class PoliciesController {
  constructor(private readonly policiesService: PoliciesService) {}

  // POST /api/v1/policies
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreatePolicyDto) {
    return this.policiesService.create(dto);
  }

  // GET /api/v1/policies?status=ACTIVE
  @Get()
  findAll(@Query('status') status?: PolicyStatus) {
    return this.policiesService.findAll(status);
  }

  // GET /api/v1/policies/:id
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.policiesService.findOne(id);
  }

  // PATCH /api/v1/policies/:id
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePolicyDto,
  ) {
    return this.policiesService.update(id, dto);
  }

  // DELETE /api/v1/policies/:id
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.policiesService.remove(id);
  }
}
