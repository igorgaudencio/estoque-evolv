import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateProductDto } from '../products/products.dto';
import { InventoryService } from '../inventory/inventory.service';
describe('validação e limites de estoque',()=>{
  it.each(['name','description','cost','price','status','lowStockThreshold'])('rejeita null em %s',async key=>{
    expect((await validate(plainToInstance(UpdateProductDto,{[key]:null}))).length).toBeGreaterThan(0);
  });
  it('permite omissão de campos no PATCH',async()=>{
    expect(await validate(plainToInstance(UpdateProductDto,{price:'12.50'}))).toHaveLength(0);
  });
  it('não escreve saldo acima do máximo por entradas acumuladas',async()=>{
    const tx={product:{findUniqueOrThrow:jest.fn().mockResolvedValue({id:'p',quantity:1000000}),updateMany:jest.fn()}};
    const db:any={$transaction:(fn:any)=>fn(tx)};
    await expect(new InventoryService(db).create({productId:'p',type:'ENTRY',quantity:1,reason:'Compra'},'u')).rejects.toThrow('Saldo excede');
    expect(tx.product.updateMany).not.toHaveBeenCalled();
  });
  it('rejeita ajuste de tela antiga após uma venda',async()=>{
    const tx={product:{findUniqueOrThrow:jest.fn().mockResolvedValue({id:'p',quantity:4}),updateMany:jest.fn()}};
    const db:any={$transaction:(fn:any)=>fn(tx)};
    await expect(new InventoryService(db).create({productId:'p',type:'ADJUSTMENT',quantity:6,expectedQuantity:5,reason:'Contagem'},'u')).rejects.toThrow('Saldo alterado');
    expect(tx.product.updateMany).not.toHaveBeenCalled();
  });
});
