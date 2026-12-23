import { createHash } from 'crypto';
export const DEMO_MARKER = 'a4c1ad4e-8b8d-4c51-9ade-cb7db02b1041';
export function demoId(label:string):string {
  const bytes=createHash('sha256').update('estoque-evolv-demo-v1:'+label).digest().subarray(0,16);
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=bytes.toString('hex');return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
export function demoData(now=new Date()) {
  const products=[
    {name:'Caderno A5',cost:'12.50',price:'24.90',initial:45},
    {name:'Caneta azul',cost:'1.20',price:'3.50',initial:120},
    {name:'Garrafa térmica 500 ml',cost:'28.00',price:'59.90',initial:25},
    {name:'Camiseta básica',cost:'22.00',price:'49.90',initial:36},
    {name:'Ecobag',cost:'9.50',price:'22.90',initial:40},
    {name:'Kit organizador',cost:'18.00',price:'39.90',initial:30},
    {name:'Mouse sem fio',cost:'35.00',price:'79.90',initial:24},
    {name:'Cabo USB-C',cost:'8.00',price:'19.90',initial:55},
    {name:'Agenda semanal',cost:'16.00',price:'34.90',initial:10},
    {name:'Estojo',cost:'7.00',price:'16.90',initial:4},
  ].map((product,index)=>({...product,id:demoId('product-'+index)}));
  const buyers=['Ana Exemplo','Bruno Exemplo','Carla Exemplo','Diego Exemplo','Equipe interna'];
  const currentDays=Math.min(now.getDate(),14);
  const sales=Array.from({length:28},(_,index)=>{
    const current=index>=14, offset=index%14;
    const createdAt=current ? new Date(now.getFullYear(),now.getMonth(),1+offset%currentDays,9+offset%8) : new Date(now.getFullYear(),now.getMonth()-1,2+offset*2,10);
    if(createdAt>now) createdAt.setTime(now.getTime());
    const first=index%8, second=(index+3)%8;
    return {id:demoId('sale-'+index),buyer:buyers[index%buyers.length],createdAt,items:[{productIndex:first,quantity:1+index%2},{productIndex:second,quantity:1}]};
  });
  return {products,sales,entryDate:new Date(now.getFullYear(),now.getMonth()-1,1,8)};
}
