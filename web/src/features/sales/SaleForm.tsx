'use client';
import { useState, useRef } from 'react';
import type { Product } from '../../components/shared';
import { productLabel } from '../../components/shared';
export default function SaleForm({products,onSave,busy}:{products:Product[];onSave:(data:Record<string,unknown>)=>Promise<boolean>;busy:boolean}){
  const [items,setItems]=useState([{productId:'',quantity:1,unitPrice:''}]);
  // Mantém visíveis as peças já escolhidas quando o operador troca os filtros.
  const knownProducts=useRef(new Map<string,Product>());
  for(const product of products)knownProducts.current.set(product.id,product);
  const activeProducts=products.filter(product=>product.status==='ACTIVE'&&product.quantity>0);
  return <form onSubmit={async event=>{
    event.preventDefault();const fields=new FormData(event.currentTarget);
    if(!confirm('Confirmar venda e saída dos produtos do estoque?'))return;
    await onSave({buyer:fields.get('buyer'),notes:fields.get('notes'),items});
  }}><h3>Registrar venda</h3>{!activeProducts.length&&<p className="empty">Nenhum produto ativo com saldo. Registre uma entrada no estoque.</p>}
    <fieldset disabled={busy||(!activeProducts.length&&!items.some(item=>item.productId))}><div className="formgrid">
      <label>Comprador / destinatário<input name="buyer" required maxLength={200}/></label>
      <label>Observações<input name="notes" maxLength={2000}/></label>
    </div>{items.map((item,index)=><div className="formgrid" key={index}>
      <label>Produto<select required value={item.productId} onChange={event=>setItems(items.map((row,i)=>i===index?{...row,productId:event.target.value,unitPrice:products.find(product=>product.id===event.target.value)?.price||''}:row))}>
        <option value="">Selecione</option>{item.productId&&!activeProducts.some(product=>product.id===item.productId)&&<option value={item.productId}>{knownProducts.current.get(item.productId)?productLabel(knownProducts.current.get(item.productId)!):'Produto selecionado'} (fora do filtro)</option>}{activeProducts.map(product=><option key={product.id} value={product.id} disabled={items.some((row,i)=>i!==index&&row.productId===product.id)}>{productLabel(product)} ({product.quantity} disponíveis)</option>)}
      </select></label>
      <label>Quantidade<input type="number" min="1" max={knownProducts.current.get(item.productId)?.quantity??1000000} required value={item.quantity} onChange={event=>setItems(items.map((row,i)=>i===index?{...row,quantity:Number(event.target.value)}:row))}/></label>
      <label>Preço unitário (R$)<input type="number" step="0.01" min="0" max="999999999999.99" required value={item.unitPrice} onChange={event=>setItems(items.map((row,i)=>i===index?{...row,unitPrice:event.target.value}:row))}/></label>
      <button type="button" onClick={()=>setItems(items.filter((_,i)=>i!==index))} disabled={items.length===1}>Remover</button>
    </div>)}<button type="button" disabled={items.length>=50} onClick={()=>setItems([...items,{productId:'',quantity:1,unitPrice:''}])}>Adicionar item</button><button>{busy?'Confirmando...':'Confirmar venda'}</button></fieldset>
  </form>;
}
