'use client';
import type { Product } from '../../components/shared';
export default function ProductForm({selected,onSave,onCancel,busy}:{selected:Product|null;onSave:(data:Record<string,unknown>)=>void;onCancel:()=>void;busy:boolean}){
  return <form key={selected?.id||'new'} onSubmit={event=>{
    event.preventDefault();const fields=new FormData(event.currentTarget);
    onSave({name:fields.get('name'),description:fields.get('description'),color:fields.get('color'),size:fields.get('size'),cost:fields.get('cost'),price:fields.get('price'),lowStockThreshold:Number(fields.get('lowStockThreshold')),...(selected?{status:fields.get('status')}:{})});
  }}><h3>{selected?'Editar produto':'Novo produto'}</h3><fieldset disabled={busy}><div className="formgrid">
    <label>Nome<input name="name" required maxLength={160} defaultValue={selected?.name}/></label>
    <label>Descrição<input name="description" maxLength={2000} defaultValue={selected?.description}/></label>
    <label>Cor<input name="color" maxLength={60} placeholder="Ex.: Azul" defaultValue={selected?.color}/></label>
    <label>Tamanho<input name="size" maxLength={30} placeholder="Ex.: P, M, G, 42 ou Único" defaultValue={selected?.size}/></label>
    <label>Custo (R$)<input name="cost" type="number" step="0.01" min="0" max="999999999999.99" required defaultValue={selected?.cost}/></label>
    <label>Preço de venda (R$)<input name="price" type="number" step="0.01" min="0" max="999999999999.99" required defaultValue={selected?.price}/></label>
    <label>Limite de estoque baixo<input name="lowStockThreshold" type="number" min="0" max="1000000" defaultValue={selected?.lowStockThreshold??5}/></label>
    {selected&&<label>Status<select name="status" defaultValue={selected.status}><option value="ACTIVE">Ativo</option><option value="INACTIVE">Inativo</option></select></label>}
  </div><button>{busy?'Salvando...':'Salvar'}</button>{selected&&<button type="button" onClick={onCancel}>Cancelar</button>}</fieldset></form>;
}
