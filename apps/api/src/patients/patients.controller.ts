import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "../common/guards/auth.guard";
import { TenantGuard } from "../common/guards/tenant.guard";
import { CreatePatientDto } from "./dto/create-patient.dto";
import { ListPatientsQueryDto } from "./dto/list-patients-query.dto";
import { UpdatePatientDto } from "./dto/update-patient.dto";
import { PatientsService } from "./patients.service";

@Controller("patients")
@UseGuards(AuthGuard, TenantGuard)
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  async create(@Req() request: Request, @Body() dto: CreatePatientDto) {
    if (!request.user?.id) throw new UnauthorizedException("SESSION_INVALID");
    if (!request.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.patientsService.create(request.tenantId, request.user.id, dto);
  }

  @Get()
  async list(@Req() request: Request, @Query() query: ListPatientsQueryDto) {
    if (!request.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.patientsService.list(request.tenantId, query);
  }

  @Post(":id/archive")
  @HttpCode(HttpStatus.OK)
  async archive(
    @Req() request: Request,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    if (!request.user?.id) throw new UnauthorizedException("SESSION_INVALID");
    if (!request.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.patientsService.archive(request.tenantId, request.user.id, id, {
      ipAddress: request.ip,
      userAgent: request.headers["user-agent"],
    });
  }

  @Put(":id")
  async update(
    @Req() request: Request,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdatePatientDto,
  ) {
    if (!request.user?.id) throw new UnauthorizedException("SESSION_INVALID");
    if (!request.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.patientsService.update(
      request.tenantId,
      request.user.id,
      id,
      dto,
    );
  }

  @Get(":id/exercises-history")
  async getExercisesHistory(
    @Req() request: Request,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    if (!request.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.patientsService.getExercisesHistory(request.tenantId, id);
  }

  @Get(":id")
  async getOne(
    @Req() request: Request,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    if (!request.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.patientsService.findOne(request.tenantId, id);
  }
}
