import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { stockTransaction } from '../common/transaction';
import { SaleDto } from './sales.dto';
@Injectable()
export class SalesService {
  constructor(private db:PrismaService) {}
  list(offset=0) { return this.db.sale.findMany({include:{items:{include:{product:{select:{name:true}}}}},orderBy:[{createdAt:'desc'},{id:'desc'}],skip:offset,take:200}); }
  get(id:string) { return this.db.sale.findUniqueOrThrow({where:{id},include:{items:{include:{product:{select:{name:true}}}}}}); }
  create(dto:SaleDto,actorId:string) {
    if (new Set(dto.items.map(item=>item.productId)).size!==dto.items.length) throw new BadRequestException('Produto duplicado na venda');
    return stockTransaction(this.db, async tx => {
      let total = new Prisma.Decimal(0), costTotal = new Prisma.Decimal(0);
      const rows:Prisma.SaleItemCreateWithoutSaleInput[] = [];
      // Stable order reduces deadlocks when two sales contain the same products.
      for (const item of [...dto.items].sort((a,b)=>a.productId.localeCompare(b.productId))) {
        const product=await tx.product.findUniqueOrThrow({where:{id:item.productId}});
        if(product.status!=='ACTIVE') throw new ConflictException('Produto inativo');
        const changed=await tx.product.updateMany({where:{id:product.id,quantity:{gte:item.quantity}},data:{quantity:{decrement:item.quantity}}});
        if(!changed.count) throw new ConflictException(`Estoque insuficiente: ${product.name}`);
        const unitPrice=new Prisma.Decimal(item.unitPrice), subtotal=unitPrice.mul(item.quantity);
        total=total.add(subtotal);costTotal=costTotal.add(product.cost.mul(item.quantity));
        if(total.greaterThan('999999999999.99')||costTotal.greaterThan('999999999999.99')) throw new BadRequestException('Valor da venda excede o limite permitido');
        rows.push({product:{connect:{id:product.id}},quantity:item.quantity,unitPrice,unitCost:product.cost,subtotal});
      }
      const sale=await tx.sale.create({data:{buyer:dto.buyer,notes:dto.notes||'',total,costTotal,items:{create:rows}},include:{items:true}});
      for(const item of sale.items) await tx.inventoryMovement.create({data:{productId:item.productId,type:'SALE',quantity:item.quantity,delta:-item.quantity,reason:'Venda',referenceId:sale.id,actorId}});
      await tx.auditLog.create({data:{actorId,action:'CREATE',entity:'Sale',entityId:sale.id,details:{total:total.toString(),costTotal:costTotal.toString(),items:sale.items.map(item=>({productId:item.productId,quantity:item.quantity}))}}});
      return sale;
    });
  }
}
