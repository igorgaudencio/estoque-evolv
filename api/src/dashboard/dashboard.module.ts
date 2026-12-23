import { Module } from '@nestjs/common';
import { FinancialModule } from '../financial/financial.module';
import { DashboardController } from './dashboard.controller';
@Module({imports:[FinancialModule],controllers:[DashboardController]})
export class DashboardModule {}
