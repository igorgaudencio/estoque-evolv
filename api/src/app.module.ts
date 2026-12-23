import { Module } from '@nestjs/common';
import { CommonModule } from './common/common.module';
import { AuthModule } from './auth/auth.module';
import { ProductsModule } from './products/products.module';
import { InventoryModule } from './inventory/inventory.module';
import { SalesModule } from './sales/sales.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { AuditModule } from './audit/audit.module';
import { HealthController } from './health.controller';
@Module({imports:[CommonModule,AuthModule,ProductsModule,InventoryModule,SalesModule,DashboardModule,AuditModule],controllers:[HealthController]})
export class AppModule {}
