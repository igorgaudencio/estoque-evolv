import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from './common/prisma.service';
@Controller('health') export class HealthController {constructor(private db:PrismaService){} @Get() async get(){try{await this.db.$queryRaw`SELECT 1`;return {status:'ok'};}catch{throw new ServiceUnavailableException();}}}
