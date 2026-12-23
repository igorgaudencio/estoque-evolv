import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { ProductDto, UpdateProductDto } from './products.dto';
import { stockTransaction } from '../common/transaction';
@Injectable()
export class ProductsService {
  constructor(private db:PrismaService) {}
  list(search?:string,offset=0,color?:string,size?:string){return this.db.product.findMany({where:{
    ...(search?{name:{contains:search.slice(0,100),mode:'insensitive' as const}}:{}),
    ...(color?{color:{equals:color,mode:'insensitive' as const}}:{}),
    ...(size?{size:{equals:size,mode:'insensitive' as const}}:{}),
  },orderBy:[{createdAt:'desc'},{id:'desc'}],skip:offset,take:200});}
  async filters(){
    // Opções do catálogo inteiro, não apenas da primeira página de produtos.
    const [colors,sizes]=await Promise.all([
      this.db.product.groupBy({by:['color'],where:{color:{not:''}},orderBy:{color:'asc'}}),
      this.db.product.groupBy({by:['size'],where:{size:{not:''}},orderBy:{size:'asc'}}),
    ]);
    const unique=(values:string[])=>[...new Map(values.map(value=>[value.toLocaleLowerCase('pt-BR'),value])).values()];
    return {colors:unique(colors.map(row=>row.color)),sizes:unique(sizes.map(row=>row.size)).sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}))};
  }
  get(id:string){return this.db.product.findUniqueOrThrow({where:{id}});}
  create(dto:ProductDto,actorId:string){return this.db.$transaction(async tx=>{
    const product=await tx.product.create({data:{name:dto.name,description:dto.description||'',color:dto.color||'',size:dto.size||'',cost:new Prisma.Decimal(dto.cost),price:new Prisma.Decimal(dto.price),lowStockThreshold:dto.lowStockThreshold??5}});
    await tx.auditLog.create({data:{actorId,action:'CREATE',entity:'Product',entityId:product.id,details:{name:product.name,color:product.color,size:product.size,cost:product.cost.toString(),price:product.price.toString()}}});return product;
  });}
  update(id:string,dto:UpdateProductDto,actorId:string){
    if(!Object.keys(dto).length)throw new BadRequestException('Nenhuma alteração enviada');
    // Serialização mantém o estado anterior da auditoria correto entre abas concorrentes.
    return stockTransaction(this.db,async tx=>{
      const before=await tx.product.findUniqueOrThrow({where:{id}});
      const product=await tx.product.update({where:{id},data:{...dto,cost:dto.cost?new Prisma.Decimal(dto.cost):undefined,price:dto.price?new Prisma.Decimal(dto.price):undefined}});
      await tx.auditLog.create({data:{actorId,action:'UPDATE',entity:'Product',entityId:id,details:{before:{name:before.name,color:before.color,size:before.size,description:before.description,lowStockThreshold:before.lowStockThreshold,cost:before.cost.toString(),price:before.price.toString(),status:before.status},changes:{...dto}}}});return product;
    });
  }
}
