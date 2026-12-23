import { Prisma } from '@prisma/client';
import { ProductsService } from './products.service';

describe('ProductsService',()=>{
  it('creates decimal prices and audit in the same transaction without setting stock',async()=>{
    const product={id:'product',name:'Caderno',cost:new Prisma.Decimal('0.10'),price:new Prisma.Decimal('0.30')};
    const tx:any={product:{create:jest.fn().mockResolvedValue(product)},auditLog:{create:jest.fn()}};
    const db:any={$transaction:jest.fn(action=>action(tx))};
    const result=await new ProductsService(db).create({name:'Caderno',cost:'0.10',price:'0.30'},'admin');
    expect(result).toBe(product);
    const data=tx.product.create.mock.calls[0][0].data;
    expect(data.cost.toString()).toBe('0.1');
    expect(data).not.toHaveProperty('quantity');
    expect(tx.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({data:expect.objectContaining({action:'CREATE',actorId:'admin',entityId:'product'})}));
  });
  it('propagates audit failure so the database transaction can roll back',async()=>{
    const tx:any={product:{create:jest.fn().mockResolvedValue({id:'p',name:'P',cost:new Prisma.Decimal(1),price:new Prisma.Decimal(2)})},auditLog:{create:jest.fn().mockRejectedValue(new Error('audit failed'))}};
    const db:any={$transaction:(action:any)=>action(tx)};
    await expect(new ProductsService(db).create({name:'P',cost:'1',price:'2'},'admin')).rejects.toThrow('audit failed');
  });
  it('rejects an empty update',()=>{
    expect(()=>new ProductsService({} as any).update('p',{},'admin')).toThrow('Nenhuma alteração enviada');
  });
});
