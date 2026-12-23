export type Product = { id:string; name:string; description:string; color:string; size:string; quantity:number; cost:string; price:string; status:string; lowStockThreshold:number };
export const productLabel = (product:Product) => [product.name,product.color,product.size].filter(Boolean).join(' · ');
export type SaleItem = { quantity:number; unitPrice:string; unitCost:string; subtotal:string; product:{name:string} };
export type Sale = { id:string; buyer:string; notes:string; total:string; costTotal:string; createdAt:string; items:SaleItem[] };
export type Movement = { id:string; productId:string; type:string; delta:number; reason:string; referenceId?:string; createdAt:string; product:{name:string} };
export const brl = (value:string|number) => Number(value).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export const date = (value:string) => new Date(value).toLocaleString('pt-BR');
