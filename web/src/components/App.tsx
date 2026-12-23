'use client';
import React, { useEffect, useState, useRef } from 'react';
import DashboardView from './DashboardView';
import SalesView from './SalesView';
import HistoryView from './HistoryView';
import type { Product, Sale, Movement } from './shared';
import { brl, productLabel } from './shared';
import { api, ApiError } from '../lib/api';
import ProductForm from '../features/products/ProductForm';
import InventoryForm from '../features/inventory/InventoryForm';
import SaleForm from '../features/sales/SaleForm';
import AuditView from '../features/audit/AuditView';

const inputDate=()=>{const date=new Date();return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`};
type Page='Dashboard'|'Produtos'|'Estoque'|'Nova venda'|'Vendas'|'Histórico'|'Auditoria';

function App(){
  const submitting=useRef(false);
  const [saving,setSaving]=useState(false),[checkingAuth,setCheckingAuth]=useState(true);
  const [auth,setAuth]=useState(false),[page,setPage]=useState<Page>('Dashboard');
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[loading,setLoading]=useState(true);
  const [products,setProducts]=useState<Product[]>([]),[sales,setSales]=useState<Sale[]>([]),[movements,setMovements]=useState<Movement[]>([]);
  const [dashboard,setDashboard]=useState<any>(null),[period,setPeriod]=useState('month');
  const [from,setFrom]=useState(inputDate),[to,setTo]=useState(inputDate);
  const [search,setSearch]=useState(''),[selected,setSelected]=useState<Product|null>(null);
  const [color,setColor]=useState(''),[size,setSize]=useState('');
  const [filters,setFilters]=useState({search:'',color:'',size:''});
  const [filterOptions,setFilterOptions]=useState<{colors:string[];sizes:string[]}>({colors:[],sizes:[]});
  const [productsLoading,setProductsLoading]=useState(false),[productRefresh,setProductRefresh]=useState(0);
  const productRequest=useRef(0);
  const productQuery=(offset=0)=>new URLSearchParams({...filters,offset:String(offset)}).toString();
  const [more,setMore]=useState({products:false,sales:false,movements:false}),[fetchingMore,setFetchingMore]=useState(false);
  const loadMore=async(kind:'products'|'sales'|'movements')=>{
    setFetchingMore(true);
    const request=productRequest.current;
    try{
      const path=kind==='movements'?'/inventory/movements':'/'+kind;
      const offset=kind==='products'?products.length:kind==='sales'?sales.length:movements.length;
      const rows=await api<any[]>(path+'?'+(kind==='products'?productQuery(offset):'offset='+offset));
      if(kind==='products'&&request!==productRequest.current)return;
      const append=(current:any[])=>[...current,...rows.filter(row=>!current.some(existing=>existing.id===row.id))];
      if(kind==='products')setProducts(append);
      if(kind==='sales')setSales(append);
      if(kind==='movements')setMovements(append);
      setMore(current=>({...current,[kind]:rows.length===(kind==='movements'?300:200)}));
    }catch(e:any){setError(e.message);if(e instanceof ApiError&&e.status===401)setAuth(false)}finally{setFetchingMore(false)}
  };
  const load=async()=>{
    setLoading(true);
    try {
      const query=new URLSearchParams({period});
      if(period==='custom'){query.set('from',from);query.set('to',to)}
      const [options,s,m,d]=await Promise.all([api<{colors:string[];sizes:string[]}>('/products/filters'),api<Sale[]>('/sales'),api<Movement[]>('/inventory/movements'),api('/dashboard?'+query)]);
      setFilterOptions(options);setSales(s);setMovements(m);setDashboard(d);setMore(current=>({...current,sales:s.length===200,movements:m.length===300}));setError('');
    } catch(e:any){setError(e.message);if(e instanceof ApiError&&e.status===401)setAuth(false)} finally {setLoading(false)}
  };
  useEffect(()=>{api('/auth/me').then(()=>setAuth(true)).catch(()=>setAuth(false)).finally(()=>setCheckingAuth(false))},[]);
  useEffect(()=>{if(auth)load()},[auth,period,from,to]);
  useEffect(()=>{
    if(!auth)return;
    const request=++productRequest.current;
    const controller=new AbortController();
    setProductsLoading(true);
    // Uma resposta antiga não pode substituir os resultados de filtros novos.
    api<Product[]>('/products?'+productQuery(),{signal:controller.signal}).then(rows=>{
      if(request!==productRequest.current)return;
      setProducts(rows);setMore(current=>({...current,products:rows.length===200}));
    }).catch(e=>{
      if(controller.signal.aborted)return;
      setProducts([]);setMore(current=>({...current,products:false}));setError(e.message);
      if(e instanceof ApiError&&e.status===401)setAuth(false);
    }).finally(()=>{if(request===productRequest.current)setProductsLoading(false)});
    return ()=>{controller.abort();productRequest.current++};
  },[auth,filters,productRefresh]);
  const submit=async(path:string,payload:any,method='POST')=>{
    if(submitting.current)return false;submitting.current=true;setSaving(true);
    try {await api(path,{method,body:JSON.stringify(payload)});setNotice('Operação concluída');setError('');setProductRefresh(value=>value+1);await load();return true}
    catch(e:any){setError(e.message);if(e instanceof ApiError&&e.status===401)setAuth(false);return false}
    finally{submitting.current=false;setSaving(false)}
  };
  if(checkingAuth)return <main className="login"><p>Verificando acesso...</p></main>;
  if(!auth) return <main className="login"><form onSubmit={async event=>{event.preventDefault();const form=new FormData(event.currentTarget);try{await api('/auth/login',{method:'POST',body:JSON.stringify({email:form.get('email'),password:form.get('password')})});setError('');setAuth(true)}catch(e:any){setError(e.message)}}}>
    <h1>Estoque Evolv</h1><p>Acesso administrativo</p>
    <label>E-mail<input name="email" type="email" required autoComplete="username"/></label>
    <label>Senha<input name="password" type="password" required autoComplete="current-password"/></label>
    <button>Entrar</button>{error&&<p className="error">{error}</p>}
  </form></main>;
  return <div className="shell"><aside><h2>Estoque Evolv</h2>
    {(['Dashboard','Produtos','Estoque','Nova venda','Vendas','Histórico','Auditoria'] as Page[]).map(item=><button className={page===item?'active':''} onClick={()=>{setPage(item);setError('');setNotice('')}} key={item}>{item}</button>)}
    <button onClick={async()=>{try{await api('/auth/logout',{method:'POST'});setAuth(false)}catch(e:any){setError(e.message)}}}>Sair</button>
  </aside><main><header><h1>{page}</h1><span>Administração interna</span></header>
    {error&&<div role="alert" className="error banner">{error}</div>}
    {notice&&<div role="status" className="success banner" onClick={()=>setNotice('')}>{notice}</div>}
    {loading?<p>Carregando...</p>:<>
      {['Produtos','Estoque','Nova venda'].includes(page)&&<form className="filters" onSubmit={event=>{event.preventDefault();setFilters({search,color,size})}}>
        <label>Buscar produto<input maxLength={100} placeholder="Nome do produto" value={search} onChange={event=>setSearch(event.target.value)}/></label>
        <label>Cor<select value={color} onChange={event=>setColor(event.target.value)}><option value="">Todas as cores</option>{filterOptions.colors.map(value=><option key={value} value={value}>{value}</option>)}</select></label>
        <label>Tamanho<select value={size} onChange={event=>setSize(event.target.value)}><option value="">Todos os tamanhos</option>{filterOptions.sizes.map(value=><option key={value} value={value}>{value}</option>)}</select></label>
        <button disabled={productsLoading}>Filtrar</button><button type="button" onClick={()=>{setSearch('');setColor('');setSize('');setFilters({search:'',color:'',size:''})}}>Limpar filtros</button>
        {productsLoading?<p role="status">Buscando produtos...</p>:!products.length&&<p role="status">Nenhum produto encontrado para os filtros selecionados.</p>}
      </form>}
      {page==='Dashboard'&&dashboard&&<DashboardView data={dashboard} period={period} from={from} to={to} onPeriod={setPeriod} onFrom={setFrom} onTo={setTo}/>}
      {page==='Produtos'&&<><ProductForm busy={saving} selected={selected} onSave={async data=>{const ok=await submit(selected?'/products/'+selected.id:'/products',data,selected?'PATCH':'POST');if(ok)setSelected(null)}} onCancel={()=>setSelected(null)}/>
        <div className="tablewrap" aria-busy={productsLoading}><table><thead><tr><th>Produto</th><th>Cor</th><th>Tamanho</th><th>Estoque</th><th>Custo</th><th>Venda</th><th>Status</th><th></th></tr></thead><tbody>
          {products.map(product=><tr key={product.id}><td>{product.name}<small>{product.description}</small></td><td>{product.color||'Não informada'}</td><td>{product.size||'Não informado'}</td><td>{product.quantity}</td><td>{brl(product.cost)}</td><td>{brl(product.price)}</td><td>{product.status}</td><td><button onClick={()=>setSelected(product)}>Editar</button></td></tr>)}
        </tbody></table></div></>}
      {page==='Estoque'&&<><InventoryForm busy={saving||productsLoading} products={products} onSave={data=>submit('/inventory/movements',data)}/><h3>Saldo atual</h3>
        <div className="tablewrap" aria-busy={productsLoading}><table><tbody>{products.map(product=><tr key={product.id}><td>{productLabel(product)}</td><td>{product.quantity} unidades</td><td>{product.quantity<=product.lowStockThreshold?'Estoque baixo':''}</td></tr>)}</tbody></table></div></>}
      {page==='Nova venda'&&<SaleForm busy={saving||productsLoading} products={products} onSave={async data=>{const ok=await submit('/sales',data);if(ok)setPage('Vendas');return ok}}/>}
      {page==='Vendas'&&<SalesView sales={sales}/>}
      {page==='Histórico'&&<HistoryView movements={movements} products={products}/>}
      {page==='Auditoria'&&<AuditView/>}
      {['Produtos','Estoque','Nova venda'].includes(page)&&more.products&&<button disabled={fetchingMore||productsLoading} onClick={()=>loadMore('products')}>Carregar mais produtos</button>}
      {page==='Vendas'&&more.sales&&<button disabled={fetchingMore} onClick={()=>loadMore('sales')}>Carregar mais vendas</button>}
      {page==='Histórico'&&more.movements&&<button disabled={fetchingMore} onClick={()=>loadMore('movements')}>Carregar mais movimentações</button>}
    </>}
  </main></div>;
}

export default App;
