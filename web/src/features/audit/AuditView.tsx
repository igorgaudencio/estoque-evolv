'use client';
import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { date } from '../../components/shared';
type Audit={id:string;action:string;entity:string;entityId:string;createdAt:string;details:unknown};
export default function AuditView(){
  const [rows,setRows]=useState<Audit[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true),[search,setSearch]=useState('');
  const [more,setMore]=useState(false),[busy,setBusy]=useState(false);
  useEffect(()=>{api<Audit[]>('/audit').then(result=>{setRows(result);setMore(result.length===300)}).catch(error=>setError(error.message)).finally(()=>setLoading(false))},[]);
  const loadMore=async()=>{
    setBusy(true);
    try{const result=await api<Audit[]>('/audit?offset='+rows.length);setRows(current=>[...current,...result.filter(row=>!current.some(existing=>existing.id===row.id))]);setMore(result.length===300)}
    catch(error:any){setError(error.message)}finally{setBusy(false)}
  };
  if(loading)return <p>Carregando auditoria...</p>;
  return <>{error&&<p role="alert" className="error banner">{error}</p>}
    <label>Buscar operação<input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Ação, entidade ou referência"/></label>
    <div className="tablewrap"><table><thead><tr><th>Data</th><th>Ação</th><th>Entidade</th><th>Referência</th><th>Alterações</th></tr></thead>
      <tbody>{rows.filter(row=>`${row.action} ${row.entity} ${row.entityId}`.toLowerCase().includes(search.toLowerCase())).map(row=><tr key={row.id}><td>{date(row.createdAt)}</td><td>{row.action}</td><td>{row.entity}</td><td>{row.entityId.slice(0,8)}</td><td><details><summary>Ver registro</summary><pre>{JSON.stringify(row.details,null,2)}</pre></details></td></tr>)}</tbody></table>{!rows.length&&<p className="empty">Nenhuma operação registrada.</p>}</div>
    {more&&<button disabled={busy} onClick={loadMore}>Carregar mais registros</button>}
  </>;
}
