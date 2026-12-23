import { BadRequestException, Controller, Get, Query, UseGuards } from '@nestjs/common';
import { IsIn, IsOptional, IsString, Matches } from 'class-validator';
import { AuthGuard } from '../common/security';
import { FinancialService } from '../financial/financial.service';

function localDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new BadRequestException('Data inválida');
  const [year, month, day] = value.split('-').map(Number);
  const result = new Date(year, month - 1, day);
  if (result.getFullYear() !== year || result.getMonth() !== month - 1 || result.getDate() !== day) {
    throw new BadRequestException('Data inválida');
  }
  return result;
}

export function dashboardPeriod(period: string, from?: string, to?: string, now = new Date()) {
  const year = now.getFullYear(), month = now.getMonth(), day = now.getDate();
  if (period === 'today') return { start: new Date(year, month, day), end: new Date(year, month, day + 1) };
  if (period === '7days') return { start: new Date(year, month, day - 6), end: new Date(year, month, day + 1) };
  if (period === 'month') return { start: new Date(year, month, 1), end: new Date(year, month + 1, 1) };
  if (period === 'previous') return { start: new Date(year, month - 1, 1), end: new Date(year, month, 1) };
  if (period === 'custom' && from && to) {
    const start = localDate(from), end = localDate(to);
    if (start > end) throw new BadRequestException('Intervalo inválido');
    end.setDate(end.getDate() + 1);
    return { start, end };
  }
  throw new BadRequestException('Período inválido');
}

export class DashboardQuery {
  @IsIn(['today','7days','month','previous','custom']) period='month';
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) from?:string;
  @IsOptional() @IsString() @Matches(/^\d{4}-\d{2}-\d{2}$/) to?:string;
}

@Controller('dashboard')
@UseGuards(AuthGuard)
export class DashboardController {
  constructor(private financial: FinancialService) {}
  @Get() get(@Query() query:DashboardQuery) {
    const { start, end } = dashboardPeriod(query.period, query.from, query.to);
    return this.financial.summary(start, end);
  }
}
