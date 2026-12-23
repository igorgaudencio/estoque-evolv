'use client';
import { useState } from 'react';
import type { Sale } from './shared';
import { brl, date } from './shared';
export default function SalesView({sales}:{sales:Sale[]}){
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [search,setSearch]=useState('');
  const filtered=sales.filter(sale=>`${sale.buyer} ${sale.id} ${sale.items.map(item=>item.product.name).join(' ')}`.toLowerCase().includes(search.toLowerCase()));
  const selected=sales.find(sale=>sale.id===selectedId);
  return <>
    <label>Buscar venda<input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Comprador, produto ou referência"/></label>
    <div className="tablewrap"><table><thead><tr><th>Data</th><th>Comprador</th><th>Itens</th><th>Total</th><th></th></tr></thead>
      <tbody>{filtered.map(sale=><tr key={sale.id}><td>{date(sale.createdAt)}</td><td>{sale.buyer}</td><td>{sale.items.map(item=>`${item.product.name} × ${item.quantity}`).join(', ')}</td><td>{brl(sale.total)}</td><td><button type="button" onClick={()=>setSelectedId(sale.id)}>Detalhes</button></td></tr>)}</tbody></table>
      {!filtered.length&&<p className="empty">Nenhuma venda encontrada.</p>}</div>
    {selected&&<section className="sale-detail"><div className="detail-title"><h2>Venda {selected.id.slice(0,8)}</h2><button type="button" onClick={()=>setSelectedId(null)}>Fechar</button></div>
      <p><strong>Data:</strong> {date(selected.createdAt)}</p><p><strong>Comprador/destinatário:</strong> {selected.buyer}</p>
      <p><strong>Observações:</strong> {selected.notes||'Nenhuma'}</p>
      <div className="tablewrap"><table><thead><tr><th>Produto</th><th>Qtd.</th><th>Preço unit.</th><th>Custo unit.</th><th>Subtotal</th></tr></thead>
        <tbody>{selected.items.map((item,index)=><tr key={index}><td>{item.product.name}</td><td>{item.quantity}</td><td>{brl(item.unitPrice)}</td><td>{brl(item.unitCost)}</td><td>{brl(item.subtotal)}</td></tr>)}</tbody></table></div>
      <p><strong>Total:</strong> {brl(selected.total)} · <strong>Custo registrado:</strong> {brl(selected.costTotal)}</p>
    </section>}
  </>;
}
