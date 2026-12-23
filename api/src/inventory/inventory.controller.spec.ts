import { InventoryService } from './inventory.service';
describe('InventoryService',()=>{it('does not record a movement when the conditional stock update fails',async()=>{const tx:any={product:{findUniqueOrThrow:jest.fn().mockResolvedValue({id:'p',quantity:1}),updateMany:jest.fn().mockResolvedValue({count:0})},inventoryMovement:{create:jest.fn()}};const db:any={$transaction:(fn:any)=>fn(tx)};await expect(new InventoryService(db).create({productId:'p',type:'EXIT',quantity:2,reason:'uso'} as any,'u')).rejects.toThrow('Estoque insuficiente');expect(tx.inventoryMovement.create).not.toHaveBeenCalled();});
it('adjusts to a final balance and preserves signed delta and audit',async()=>{
  const tx:any={product:{findUniqueOrThrow:jest.fn().mockResolvedValue({id:'p',quantity:5}),updateMany:jest.fn().mockResolvedValue({count:1})},inventoryMovement:{create:jest.fn().mockResolvedValue({id:'movement'})},auditLog:{create:jest.fn()}};
  const db:any={$transaction:(action:any)=>action(tx)};
   await new InventoryService(db).create({productId:'p',type:'ADJUSTMENT',quantity:2,expectedQuantity:5,reason:'Conferência'},'admin');
  expect(tx.inventoryMovement.create).toHaveBeenCalledWith({data:expect.objectContaining({quantity:3,delta:-3,type:'ADJUSTMENT'})});
  expect(tx.auditLog.create).toHaveBeenCalledWith({data:expect.objectContaining({details:expect.objectContaining({before:5,after:2,delta:-3})})});
});});
