import { Controller, Get, Module, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Role } from '../common/enums';
import { Roles } from '../common/security';
import { ReportsService } from './reports.service';

@ApiTags('admin-reports')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('dashboard/stats')
  stats() {
    return this.reports.dashboard();
  }

  @Get('debtors')
  @ApiQuery({ name: 'groupId', required: false })
  debtors(@Query('groupId', new ParseUUIDPipe({ optional: true })) groupId?: string) {
    return this.reports.debtors(groupId);
  }
}

@Module({ controllers: [ReportsController], providers: [ReportsService] })
export class ReportsModule {}
