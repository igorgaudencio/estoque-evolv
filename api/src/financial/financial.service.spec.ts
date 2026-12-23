import { Prisma } from '@prisma/client';
import { FinancialService } from './financial.service';
describe('FinancialService',()=>{it('uses decimal arithmetic and historical sale cost',async()=>{const db:any={sale:{findMany:jest.fn().mockResolvedValue([{total:new Prisma.Decimal('0.30'),costTotal:new Prisma.Decimal('0.10'),items:[],createdAt:new Date('2026-01-01')}]),aggregate:jest.fn().mockResolvedValue({_sum:{total:new Prisma.Decimal('0.30')}})},product:{findMany:jest.fn().mockResolvedValue([{cost:new Prisma.Decimal('0.10'),quantity:3,lowStockThreshold:2}])}};db.$transaction=(action:any)=>action(db);const result=await new FinancialService(db).summary(new Date('2026-01-01'),new Date('2026-01-02'));expect(result.profit.toString()).toBe('0.2');expect(result.stockValue.toString()).toBe('0.3');expect(result.salesCount).toBe(1);});});
import { financialTotals } from './financial.service';
it('handles empty revenue and decimal totals without rounding drift',()=>{
  expect(financialTotals([]).margin).toBe('0');
  const result=financialTotals([{total:new Prisma.Decimal('0.10'),costTotal:new Prisma.Decimal('0.04')},{total:new Prisma.Decimal('0.20'),costTotal:new Prisma.Decimal('0.08')}]);
  expect(result.revenue.toString()).toBe('0.3');expect(result.profit.toString()).toBe('0.18');expect(result.margin).toBe('60');expect(result.averageTicket.toString()).toBe('0.15');
});
