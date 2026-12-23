import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { AuthGuard } from './security';
@Global()
@Module({providers:[PrismaService,AuthGuard],exports:[PrismaService,AuthGuard]})
export class CommonModule {}
