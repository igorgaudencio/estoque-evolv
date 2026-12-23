import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../src/common/prisma.service';
import { ProductsService } from '../src/products/products.service';
import { InventoryService } from '../src/inventory/inventory.service';
import { SalesService } from '../src/sales/sales.service';
import { FinancialService } from '../src/financial/financial.service';
import { AuthService } from '../src/auth/auth.service';
import { UsersService } from '../src/users/users.service';
import { AuthGuard } from '../src/common/security';
const db=new PrismaService();
const productIds:string[]=[];
const runId=randomUUID();
async function main(){
  if(process.env.ALLOW_INTEGRATION_TESTS!=='true')throw new Error('Defina ALLOW_INTEGRATION_TESTS=true.');
  const admin=await db.user.findFirst();assert(admin,'Administrador ausente');
  const products=new ProductsService(db),inventory=new InventoryService(db),sales=new SalesService(db),financial=new FinancialService(db);
  const makeProduct=async(quantity:number)=>{
    const product=await products.create({name:'[Teste integração] '+runId,cost:'1.10',price:'3.30'},admin.id);
    productIds.push(product.id);
    if(quantity)await inventory.create({productId:product.id,type:'ENTRY',quantity,reason:'Teste automatizado'},admin.id);
    return product;
  };
  try{
    const moneyProduct=await makeProduct(3);
    const sale=await sales.create({buyer:'Teste '+runId,items:[{productId:moneyProduct.id,quantity:3,unitPrice:'3.30'}]},admin.id);
    assert.equal(sale.total.toString(),'9.9');assert.equal(sale.costTotal.toString(),'3.3');
    assert.equal((await db.product.findUniqueOrThrow({where:{id:moneyProduct.id}})).quantity,0);
    assert.equal(await db.inventoryMovement.count({where:{referenceId:sale.id,type:'SALE'}}),1);
    await db.sale.update({where:{id:sale.id},data:{createdAt:new Date('1920-01-01T12:00:00Z')}});
    const report=await financial.summary(new Date('1920-01-01T00:00:00Z'),new Date('1920-01-02T00:00:00Z'));
    assert.equal(report.revenue.toString(),'9.9');assert.equal(report.profit.toString(),'6.6');
    await assert.rejects(()=>inventory.create({productId:moneyProduct.id,type:'EXIT',quantity:1,reason:'Sem saldo'},admin.id));
    const before=await makeProduct(5),zero=await makeProduct(0);
    await assert.rejects(()=>sales.create({buyer:'Rollback '+runId,items:[{productId:before.id,quantity:2,unitPrice:'3.30'},{productId:zero.id,quantity:1,unitPrice:'3.30'}]},admin.id));
    assert.equal((await db.product.findUniqueOrThrow({where:{id:before.id}})).quantity,5);
    assert.equal(await db.sale.count({where:{buyer:'Rollback '+runId}}),0);
    const forcedFailure=await makeProduct(5);
    await assert.rejects(()=>sales.create({buyer:'Falha auditoria '+runId,items:[{productId:forcedFailure.id,quantity:1,unitPrice:'3.30'}]},'00000000-0000-4000-8000-000000000000'));
    assert.equal((await db.product.findUniqueOrThrow({where:{id:forcedFailure.id}})).quantity,5);
    assert.equal(await db.sale.count({where:{buyer:'Falha auditoria '+runId}}),0);
    const raceProduct=await makeProduct(1);
    const race=await Promise.allSettled([1,2].map(()=>sales.create({buyer:'Concorrência '+runId,items:[{productId:raceProduct.id,quantity:1,unitPrice:'3.30'}]},admin.id)));
    assert.equal(race.filter(result=>result.status==='fulfilled').length,1);
    assert.equal((await db.product.findUniqueOrThrow({where:{id:raceProduct.id}})).quantity,0);
    assert.equal(await db.sale.count({where:{buyer:'Concorrência '+runId}}),1);
    // O filtro precisa encontrar uma variante fora da primeira página do catálogo.
    const variant=await makeProduct(0);
    await products.update(variant.id,{color:'Azul',size:'M'},admin.id);
    await db.product.update({where:{id:variant.id},data:{createdAt:new Date('1900-01-01')}});
    const otherIds=Array.from({length:201},()=>randomUUID());productIds.push(...otherIds);
    await db.product.createMany({data:otherIds.map((id,index)=>({id,name:'[Teste filtros] '+runId,cost:'1',price:'2',color:index===0?'Azul':'Branco',size:'G'}))});
    assert(!(await products.list()).some(row=>row.id===variant.id));
    assert.deepEqual((await products.list(undefined,0,'azul','m')).map(row=>row.id),[variant.id]);
    assert.equal((await products.list(undefined,0,'Azul','G')).length,1);
    assert.equal((await products.list(undefined,0,'Branco')).length,200);
    assert.equal((await products.list(undefined,200,'Branco')).length,0);
    assert.equal((await products.list(undefined,0,'Azul','PP')).length,0);
    const options=await products.filters();assert(options.colors.includes('Azul'));assert(options.sizes.includes('M'));
    const audit=await db.auditLog.findFirstOrThrow({where:{entityId:variant.id,action:'UPDATE'}});
    assert.equal((audit.details as any).changes.color,'Azul');
    if(process.env.ADMIN_EMAIL&&process.env.ADMIN_PASSWORD){
      const auth=new AuthService(db,new UsersService(db));await auth.onModuleInit();
      await assert.rejects(()=>auth.login(process.env.ADMIN_EMAIL!,'incorrect-'+randomUUID()));
      const session=await auth.login(process.env.ADMIN_EMAIL,process.env.ADMIN_PASSWORD);
      const request:any={cookies:{session:session.token}},context:any={switchToHttp:()=>({getRequest:()=>request})};
      try{assert.equal(await new AuthGuard(db).canActivate(context),true);}finally{await auth.logout(session.token);}
      await assert.rejects(()=>new AuthGuard(db).canActivate(context));
    }
    console.log('Integração PostgreSQL: dinheiro, estoque, rollback, concorrência e filtros de cor/tamanho além da primeira página passaram. Registros temporários serão removidos.');
  }finally{
    await db.$transaction(async tx=>{
      const testSales=await tx.sale.findMany({where:{items:{some:{productId:{in:productIds}}}},select:{id:true}});
      const saleIds=testSales.map(sale=>sale.id);
      await tx.auditLog.deleteMany({where:{entityId:{in:[...productIds,...saleIds]}}});
      await tx.inventoryMovement.deleteMany({where:{productId:{in:productIds}}});
      await tx.saleItem.deleteMany({where:{saleId:{in:saleIds}}});
      await tx.sale.deleteMany({where:{id:{in:saleIds}}});
      await tx.product.deleteMany({where:{id:{in:productIds}}});
    });
  }
}
main().catch(error=>{console.error(error instanceof Error?error.message:'Falha de integração');process.exitCode=1}).finally(()=>db.$disconnect());
