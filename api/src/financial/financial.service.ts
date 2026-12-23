import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { retailIndicators } from './retail';

export function financialTotals(sales:{total:Prisma.Decimal;costTotal:Prisma.Decimal}[]){
  const revenue=sales.reduce((sum,sale)=>sum.add(sale.total),new Prisma.Decimal(0));
  const cost=sales.reduce((sum,sale)=>sum.add(sale.costTotal),new Prisma.Decimal(0));
  const profit=revenue.sub(cost);
  return {revenue,cost,profit,salesCount:sales.length,margin:revenue.isZero()?'0':profit.div(revenue).mul(100).toDecimalPlaces(2).toString(),averageTicket:sales.length?revenue.div(sales.length).toDecimalPlaces(2):new Prisma.Decimal(0)};
}
function dayKey(date:Date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;}
@Injectable()
export class FinancialService {
  constructor(private db:PrismaService) {}
  async summary(from:Date,to:Date){
    // All indicators observe the same database snapshot while sales may continue.
    const [sales,all,products]=await this.db.$transaction(async tx=>Promise.all([
      tx.sale.findMany({where:{createdAt:{gte:from,lt:to}},include:{items:{include:{product:{select:{name:true}}}}},orderBy:{createdAt:'desc'}}),
      tx.sale.aggregate({_sum:{total:true}}),tx.product.findMany(),
    ]),{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead});
    const totals=financialTotals(sales);
    const stockValue=products.reduce((sum,product)=>sum.add(product.cost.mul(product.quantity)),new Prisma.Decimal(0));
    const grouped=new Map<string,{id:string;name:string;quantity:number}>();
    const daily=new Map<string,{date:string;revenue:Prisma.Decimal;count:number}>();
    for(const sale of sales){
      const key=dayKey(sale.createdAt),day=daily.get(key)||{date:key,revenue:new Prisma.Decimal(0),count:0};
      day.revenue=day.revenue.add(sale.total);day.count++;daily.set(key,day);
      for(const item of sale.items){
        const product=grouped.get(item.productId)||{id:item.productId,name:item.product.name,quantity:0};
        product.quantity+=item.quantity;grouped.set(item.productId,product);
      }
    }
    return {...retailIndicators(products,sales.flatMap(sale=>sale.items),from,to),revenueTotal:all._sum.total||new Prisma.Decimal(0),...totals,stockValue,topProducts:[...grouped.values()].sort((a,b)=>b.quantity-a.quantity).slice(0,5),recentSales:sales.slice(0,5),lowStock:products.filter(product=>product.status==='ACTIVE'&&product.quantity<=product.lowStockThreshold),evolution:[...daily.values()].sort((a,b)=>a.date.localeCompare(b.date))};
  }
}
