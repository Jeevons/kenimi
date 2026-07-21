import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
  UseGuards,
  ForbiddenException,
  UnauthorizedException,
  ParseUUIDPipe,
} from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "../common/guards/auth.guard";
import { TenantGuard } from "../common/guards/tenant.guard";
import { ExercisesService } from "./exercises.service";
import { CreateExerciseDto } from "./dto/create-exercise.dto";
import { UpdateExerciseDto } from "./dto/update-exercise.dto";

@Controller("exercises")
@UseGuards(AuthGuard, TenantGuard)
export class ExercisesController {
  constructor(private readonly exercisesService: ExercisesService) {}

  @Get()
  list(@Req() request: Request) {
    if (!request.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.exercisesService.list(request.tenantId);
  }

  @Post()
  create(@Req() request: Request, @Body() dto: CreateExerciseDto) {
    if (!request.user?.id) throw new UnauthorizedException("SESSION_INVALID");
    if (!request.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.exercisesService.create(request.tenantId, request.user.id, dto);
  }

  @Get(":id")
  findOne(@Req() request: Request, @Param("id", ParseUUIDPipe) id: string) {
    if (!request.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.exercisesService.findOne(request.tenantId, id);
  }

  @Patch(":id")
  update(
    @Req() request: Request,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateExerciseDto,
  ) {
    if (!request.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.exercisesService.update(request.tenantId, id, dto);
  }

  @Delete(":id")
  archive(@Req() request: Request, @Param("id", ParseUUIDPipe) id: string) {
    if (!request.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.exercisesService.archive(request.tenantId, id);
  }
}
