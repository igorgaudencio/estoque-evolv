export class ApiError extends Error {
  constructor(message:string,public status:number){super(message);}
}
export async function api<T=unknown>(path:string,options:RequestInit={}):Promise<T>{
  const response=await fetch('/api'+path,{credentials:'include',headers:{'Content-Type':'application/json'},...options});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new ApiError(Array.isArray(data.message)?data.message.join(', '):data.message||'Não foi possível concluir a operação.',response.status);
  return data as T;
}
