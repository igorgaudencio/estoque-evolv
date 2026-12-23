'use client';
import type { Product } from '../../components/shared';
import { productLabel } from '../../components/shared';
export default function InventoryForm({products,onSave,busy}:{products:Product[];onSave:(data:Record<string,unknown>)=>void;busy:boolean}){
  return <form onSubmit={event=>{
    event.preventDefault();const fields=new FormData(event.currentTarget),type=String(fields.get('type'));
    if(type!=='ENTRY'&&!confirm('Confirmar retirada ou ajuste de estoque?'))return;
    onSave({productId:fields.get('productId'),type,quantity:Number(fields.get('quantity')),reason:fields.get('reason'),...(type==='ADJUSTMENT'?{expectedQuantity:products.find(product=>product.id===fields.get('productId'))?.quantity}:{})});
  }}><h3>Movimentar estoque</h3><fieldset disabled={busy||!products.length}><div className="formgrid">
    <label>Produto<select name="productId" required>{products.map(product=><option value={product.id} key={product.id}>{productLabel(product)} ({product.quantity} disponíveis)</option>)}</select></label>
    <label>Operação<select name="type"><option value="ENTRY">Entrada</option><option value="EXIT">Saída</option><option value="ADJUSTMENT">Ajustar para novo saldo</option></select></label>
    <label>Quantidade / novo saldo<input name="quantity" type="number" min="0" max="1000000" required/></label>
    <label>Motivo<input name="reason" required maxLength={500}/></label>
  </div><p className="help">No ajuste, informe a quantidade final que deve existir no estoque.</p><button>{busy?'Registrando...':'Registrar'}</button></fieldset></form>;
}
