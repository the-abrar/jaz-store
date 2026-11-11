import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators';
import { JwtAuthGuard } from '../common/guards/auth.guard';
import { ReportsService } from './reports.service';

@Controller('reports')
@UseGuards(JwtAuthGuard)
@Roles(Role.ADMIN)
export class ReportsController {
  constructor(private reports: ReportsService) {}

  @Get()
  async list(
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
  ) {
    return this.reports.list({ dateFrom, dateTo });
  }
}
