import { Prisma } from '@prisma/client';
import { stockTransaction } from './transaction';
describe('serializable transactions',()=>{
  const conflict=()=>new Prisma.PrismaClientKnownRequestError('conflict',{code:'P2034',clientVersion:'5'});
  it('retries serialization conflicts and preserves the result',async()=>{
    const transaction=jest.fn().mockRejectedValueOnce(conflict()).mockResolvedValue('ok');
    expect(await stockTransaction({$transaction:transaction} as any,async()=>'' )).toBe('ok');
    expect(transaction).toHaveBeenCalledTimes(2);
  });
  it('stops after three serialization failures',async()=>{
    const transaction=jest.fn().mockRejectedValue(conflict());
    await expect(stockTransaction({$transaction:transaction} as any,async()=>'' )).rejects.toThrow('simultaneamente');
    expect(transaction).toHaveBeenCalledTimes(3);
  });
  it('does not retry business failures',async()=>{
    const transaction=jest.fn().mockRejectedValue(new Error('Estoque insuficiente'));
    await expect(stockTransaction({$transaction:transaction} as any,async()=>'' )).rejects.toThrow('Estoque insuficiente');
    expect(transaction).toHaveBeenCalledTimes(1);
  });
});
