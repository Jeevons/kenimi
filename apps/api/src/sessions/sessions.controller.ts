import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Req,
  UseGuards,
  UnauthorizedException,
  ForbiddenException,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ParseUUIDPipe } from "@nestjs/common";
import type { Request } from "express";
import { AuthGuard } from "../common/guards/auth.guard";
import { TenantGuard } from "../common/guards/tenant.guard";
import { SessionsService } from "./sessions.service";
import { CreateSessionDto } from "./dto/create-session.dto";

@Controller("sessions")
@UseGuards(AuthGuard, TenantGuard)
export class SessionsController {
  constructor(private readonly sessions: SessionsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Req() req: Request, @Body() dto: CreateSessionDto) {
    if (!req.user?.id) throw new UnauthorizedException("SESSION_INVALID");
    if (!req.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.sessions.create(
      req.tenantId,
      req.user.id,
      dto,
      req.ip,
      req.headers["user-agent"] ?? null,
    );
  }

  @Get(":id")
  async findOne(
    @Req() req: Request,
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
  ) {
    if (!req.tenantId) throw new ForbiddenException("TENANT_NOT_BOUND");
    return this.sessions.findOne(req.tenantId, id);
  }
}
