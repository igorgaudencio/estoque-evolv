import { Prisma } from '@prisma/client';
import { retailIndicators } from './retail';
describe('indicadores de varejo',()=>{
  it('separa ruptura ativa, ABC e cobertura sem incluir dias futuros',()=>{
    const products=[{id:'a',name:'A',status:'ACTIVE',quantity:20},{id:'b',name:'B',status:'ACTIVE',quantity:0},{id:'c',name:'C',status:'INACTIVE',quantity:0}];
    const result=retailIndicators(products,[{productId:'a',quantity:10,subtotal:new Prisma.Decimal(80)},{productId:'b',quantity:5,subtotal:new Prisma.Decimal(20)}],new Date('2026-01-01'),new Date('2026-02-01'),new Date('2026-01-11'));
    expect(result.outOfStockPercent).toBe(50);
    expect(result.stockAnalysis.map(row=>row.abc)).toEqual(['A','B','Sem faturamento']);
    expect(result.stockAnalysis.map(row=>row.coverageDays)).toEqual([20,0,null]);
  });
  it('não divide por zero sem produtos ou vendas',()=>{
    expect(retailIndicators([],[],new Date(),new Date()).outOfStockPercent).toBe(0);
  });
});
