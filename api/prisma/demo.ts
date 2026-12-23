import { Prisma, PrismaClient } from '@prisma/client';
import { DEMO_MARKER, demoData, demoId } from '../src/common/demo-data';
const db=new PrismaClient();
async function main(){
  if(process.env.ALLOW_DEMO_SEED!=='true') throw new Error('Defina ALLOW_DEMO_SEED=true para carregar dados fictícios.');
  const result=await db.$transaction(async tx=>{
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(4812041)`;
    if(await tx.auditLog.findUnique({where:{id:DEMO_MARKER}})) return 'Carga de demonstração já aplicada; nenhum dado foi alterado.';
    const admin=await tx.user.findFirst();
    if(!admin) throw new Error('Crie o administrador antes de carregar a demonstração.');
    const {products,sales,entryDate}=demoData();
    for(const product of products){
      await tx.product.create({data:{id:product.id,name:'[Demo] '+product.name,description:'Produto fictício para demonstração do MVP.',cost:product.cost,price:product.price,quantity:product.initial,lowStockThreshold:5,createdAt:entryDate}});
      await tx.inventoryMovement.create({data:{id:demoId('entry-'+product.id),productId:product.id,type:'ENTRY',quantity:product.initial,delta:product.initial,reason:'Carga inicial de demonstração',actorId:admin.id,createdAt:entryDate}});
      await tx.auditLog.create({data:{actorId:admin.id,action:'CREATE',entity:'Product',entityId:product.id,createdAt:entryDate,details:{source:'demo',initialQuantity:product.initial}}});
    }
    for(const sale of sales){
      let total=new Prisma.Decimal(0),costTotal=new Prisma.Decimal(0);
      const items=sale.items.map(item=>{
        const product=products[item.productIndex],unitPrice=new Prisma.Decimal(product.price),unitCost=new Prisma.Decimal(product.cost),subtotal=unitPrice.mul(item.quantity);
        total=total.add(subtotal);costTotal=costTotal.add(unitCost.mul(item.quantity));
        return {productId:product.id,quantity:item.quantity,unitPrice,unitCost,subtotal};
      });
      await tx.sale.create({data:{id:sale.id,buyer:sale.buyer,notes:'Venda fictícia de demonstração.',createdAt:sale.createdAt,total,costTotal,items:{create:items}}});
      for(const item of items){
        const changed=await tx.product.updateMany({where:{id:item.productId,quantity:{gte:item.quantity}},data:{quantity:{decrement:item.quantity}}});
        if(changed.count!==1) throw new Error('Carga inconsistente: estoque insuficiente.');
        await tx.inventoryMovement.create({data:{productId:item.productId,type:'SALE',quantity:item.quantity,delta:-item.quantity,reason:'Venda de demonstração',referenceId:sale.id,actorId:admin.id,createdAt:sale.createdAt}});
      }
      await tx.auditLog.create({data:{actorId:admin.id,action:'CREATE',entity:'Sale',entityId:sale.id,createdAt:sale.createdAt,details:{source:'demo',total:total.toString(),costTotal:costTotal.toString()}}});
    }
    const withdrawalProduct=products[8];
    await tx.product.update({where:{id:withdrawalProduct.id},data:{quantity:{decrement:6}}});
    await tx.inventoryMovement.create({data:{productId:withdrawalProduct.id,type:'EXIT',quantity:6,delta:-6,reason:'Distribuição interna de demonstração',actorId:admin.id}});
    await tx.auditLog.create({data:{actorId:admin.id,action:'EXIT',entity:'Product',entityId:withdrawalProduct.id,details:{source:'demo',delta:-6}}});
    const adjustedProduct=products[9];
    await tx.product.update({where:{id:adjustedProduct.id},data:{quantity:3}});
    await tx.inventoryMovement.create({data:{productId:adjustedProduct.id,type:'ADJUSTMENT',quantity:1,delta:-1,reason:'Conferência física de demonstração',actorId:admin.id}});
    await tx.auditLog.create({data:{actorId:admin.id,action:'ADJUSTMENT',entity:'Product',entityId:adjustedProduct.id,details:{source:'demo',before:4,after:3,delta:-1}}});
    await tx.auditLog.create({data:{id:DEMO_MARKER,actorId:admin.id,action:'DEMO_SEED',entity:'DemoSeed',entityId:'v1',details:{products:products.length,sales:sales.length}}});
    return `${products.length} produtos, ${sales.length} vendas e movimentações de demonstração criados.`;
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:30000});
  console.log(result);
}
main().catch(error=>{console.error(error instanceof Error?error.message:'Falha na população');process.exitCode=1}).finally(()=>db.$disconnect());
