import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { AuthGuard } from '../common/security';
import { PageQuery } from '../common/list.dto';
@Controller('audit') @UseGuards(AuthGuard)
export class AuditController {
  constructor(private db:PrismaService) {}
  @Get() list(@Query() query:PageQuery){return this.db.auditLog.findMany({orderBy:[{createdAt:'desc'},{id:'desc'}],skip:query.offset,take:300});}
}
