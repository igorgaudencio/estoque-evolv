import { Prisma } from '@prisma/client';

type Stock = {id:string;name:string;quantity:number;status:string};
type Item = {productId:string;quantity:number;subtotal:Prisma.Decimal};
// ABC por faturamento líquido de descontos; fronteiras de 80% e 95%.
export function retailIndicators(products:Stock[],items:Item[],from:Date,to:Date,now=new Date()) {
  const days=Math.max(0,(Math.min(to.getTime(),now.getTime())-from.getTime())/86400000);
  const grouped=new Map<string,{units:number;revenue:Prisma.Decimal}>();
  for(const item of items){
    const row=grouped.get(item.productId)||{units:0,revenue:new Prisma.Decimal(0)};
    row.units+=item.quantity;row.revenue=row.revenue.add(item.subtotal);grouped.set(item.productId,row);
  }
  const rows=products.map(product=>({...product,units:grouped.get(product.id)?.units||0,revenue:grouped.get(product.id)?.revenue||new Prisma.Decimal(0)}))
    .sort((a,b)=>b.revenue.comparedTo(a.revenue)||a.id.localeCompare(b.id));
  const total=rows.reduce((sum,row)=>sum.add(row.revenue),new Prisma.Decimal(0));
  let cumulative=new Prisma.Decimal(0);
  const stockAnalysis=rows.map(row=>{
    const share=total.isZero()?new Prisma.Decimal(0):cumulative.div(total);
    const abc=row.revenue.isZero()?'Sem faturamento':share.lessThan('0.8')?'A':share.lessThan('0.95')?'B':'C';
    cumulative=cumulative.add(row.revenue);
    return {...row,abc,coverageDays:row.units>0&&days>0?Math.round(row.quantity*days/row.units*10)/10:null};
  });
  const active=products.filter(product=>product.status==='ACTIVE');
  const outOfStock=active.filter(product=>product.quantity===0).length;
  return {stockAnalysis,outOfStock,outOfStockPercent:active.length?Math.round(outOfStock/active.length*1000)/10:0};
}
