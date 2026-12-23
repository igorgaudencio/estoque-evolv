import { demoData, demoId } from './demo-data';
describe('demo dataset',()=>{
  it('keeps balances nonnegative and supplies sales in both periods',()=>{
    const now=new Date(2026,9,8,12),data=demoData(now),balances=data.products.map(p=>p.initial);
    for(const sale of data.sales){expect(sale.createdAt<=now).toBe(true);for(const item of sale.items) balances[item.productIndex]-=item.quantity;}
    expect(balances.every(balance=>balance>=0)).toBe(true);
    expect(data.sales.some(s=>s.createdAt.getMonth()===8)).toBe(true);
    expect(data.sales.some(s=>s.createdAt.getMonth()===9)).toBe(true);
    expect(new Set(data.products.map(p=>p.id)).size).toBe(data.products.length);
    expect(demoId('product-0')).toBe(data.products[0].id);
  });
});
