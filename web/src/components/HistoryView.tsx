'use client';
import { useState } from 'react';
import type { Movement, Product } from './shared';
import { date } from './shared';
export default function HistoryView({movements,products}:{movements:Movement[];products:Product[]}){
  const [productId,setProductId]=useState(''),[type,setType]=useState('');
  const rows=movements.filter(m=>(!productId||m.productId===productId)&&(!type||m.type===type));
  return <><div className="filters"><label>Produto<select value={productId} onChange={event=>setProductId(event.target.value)}><option value="">Todos</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>Tipo<select value={type} onChange={event=>setType(event.target.value)}><option value="">Todos</option><option value="ENTRY">Entrada</option><option value="EXIT">Saída</option><option value="ADJUSTMENT">Ajuste</option><option value="SALE">Venda</option></select></label></div>
    <div className="tablewrap"><table><thead><tr><th>Data</th><th>Produto</th><th>Tipo</th><th>Variação</th><th>Motivo</th><th>Referência</th></tr></thead>
      <tbody>{rows.map(m=><tr key={m.id}><td>{date(m.createdAt)}</td><td>{m.product.name}</td><td>{m.type}</td><td>{m.delta>0?'+':''}{m.delta}</td><td>{m.reason}</td><td>{m.referenceId?.slice(0,8)||'—'}</td></tr>)}</tbody></table>{!rows.length&&<p className="empty">Nenhuma movimentação encontrada.</p>}</div>
  </>;
}
