'use client';
import type { Product, Sale } from './shared';
import { brl, date } from './shared';

type Dashboard = {
  revenueTotal:string; revenue:string; cost:string; profit:string; averageTicket:string;
  stockValue:string; salesCount:number; margin:string;
  topProducts:{id:string;name:string;quantity:number}[]; lowStock:Product[]; recentSales:Sale[];
  evolution:{date:string;revenue:string;count:number}[];
  outOfStock:number;outOfStockPercent:number;
  stockAnalysis:{id:string;name:string;units:number;revenue:string;abc:string;coverageDays:number|null}[];
};
type Props = { data:Dashboard; period:string; from:string; to:string; onPeriod:(value:string)=>void; onFrom:(value:string)=>void; onTo:(value:string)=>void };
export default function DashboardView({data,period,from,to,onPeriod,onFrom,onTo}:Props){
  const maxRevenue=Math.max(1,...data.evolution.map(day=>Number(day.revenue)));
  const cards:[string,string|number,boolean][]=[
    ['Faturamento total',data.revenueTotal,true],['Faturamento no período',data.revenue,true],
    ['Custo vendido',data.cost,true],['Lucro estimado',data.profit,true],
    ['Ticket médio',data.averageTicket,true],['Valor do estoque',data.stockValue,true],
    ['Vendas',data.salesCount,false],['Margem',`${data.margin}%`,false],
    ['Produtos ativos sem estoque',data.outOfStock,false],['Ruptura atual',`${data.outOfStockPercent}%`,false]
  ];
  return <>
    <div className="filters"><label>Período<select value={period} onChange={event=>onPeriod(event.target.value)}>
      <option value="today">Hoje</option><option value="7days">Últimos 7 dias</option>
      <option value="month">Mês atual</option><option value="previous">Mês anterior</option>
      <option value="custom">Personalizado</option>
    </select></label>
    {period==='custom'&&<><label>De<input type="date" value={from} max={to} onChange={event=>onFrom(event.target.value)}/></label>
      <label>Até<input type="date" value={to} min={from} onChange={event=>onTo(event.target.value)}/></label></>}</div>
    <div className="cards">{cards.map(([label,value,money])=><article key={label}><small>{label}</small><strong>{money?brl(value):value}</strong></article>)}</div>
    <section><h3>Reposição e curva ABC</h3><p>ABC por faturamento no período (80% / 95%). Cobertura estimada: saldo atual dividido pela venda média diária do período decorrido. Não representa disponibilidade histórica nem previsão sazonal.</p>
      <div className="tablewrap"><table><thead><tr><th>Produto</th><th>Unidades vendidas</th><th>Faturamento</th><th>ABC</th><th>Cobertura (dias)</th></tr></thead><tbody>
        {data.stockAnalysis.map(row=><tr key={row.id}><td>{row.name}</td><td>{row.units}</td><td>{brl(row.revenue)}</td><td>{row.abc}</td><td>{row.coverageDays??'Sem base de vendas'}</td></tr>)}
      </tbody></table></div></section>
    <div className="grid">
      <section><h3>Produtos mais vendidos</h3>{data.topProducts.length?data.topProducts.map(product=><p key={product.id}>{product.name} · {product.quantity} unidades</p>):<p className="empty">Nenhuma venda no período.</p>}</section>
      <section><h3>Estoque baixo</h3>{data.lowStock.length?data.lowStock.map(product=><p key={product.id}>{product.name} · {product.quantity} unidades</p>):<p className="empty">Nenhum produto com estoque baixo.</p>}</section>
      <section><h3>Evolução do faturamento</h3>{data.evolution.length?data.evolution.map(day=><div className="chartrow" key={day.date}><span>{day.date}</span><div className="bartrack"><div className="bar" style={{width:`${Math.max(2,Number(day.revenue)/maxRevenue*100)}%`}}/></div><strong>{brl(day.revenue)}</strong></div>):<p className="empty">Sem faturamento no período.</p>}</section>
      <section><h3>Vendas recentes</h3>{data.recentSales.length?data.recentSales.map(sale=><p key={sale.id}>{date(sale.createdAt)} · {sale.buyer} · {brl(sale.total)}</p>):<p className="empty">Nenhuma venda no período.</p>}</section>
    </div>
  </>;
}
