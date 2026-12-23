import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ProductDto } from '../products/products.dto';
import { MovementDto } from '../inventory/inventory.dto';
import { SaleDto } from '../sales/sales.dto';
describe('external input validation',()=>{
  it('rejects whitespace product names and financial floats',async()=>{
    expect((await validate(plainToInstance(ProductDto,{name:'   ',cost:0.1,price:'2.00'}))).length).toBeGreaterThan(0);
  });
  it('accepts decimal strings and trims names',async()=>{
    const dto=plainToInstance(ProductDto,{name:'  Caderno  ',cost:'0.10',price:'0.30'});
    expect(await validate(dto)).toHaveLength(0);expect(dto.name).toBe('Caderno');
  });
  it('rejects zero sale quantities and blank buyers',async()=>{
    const dto=plainToInstance(SaleDto,{buyer:' ',items:[{productId:'a4c1ad4e-8b8d-4c51-9ade-cb7db02b1041',quantity:0,unitPrice:'3.30'}]});
    expect((await validate(dto)).length).toBeGreaterThan(0);
  });
  it('rejects stock movement without a reason',async()=>{
    const dto=plainToInstance(MovementDto,{productId:'a4c1ad4e-8b8d-4c51-9ade-cb7db02b1041',type:'ENTRY',quantity:2,reason:'  '});
    expect((await validate(dto)).length).toBeGreaterThan(0);
  });
});
