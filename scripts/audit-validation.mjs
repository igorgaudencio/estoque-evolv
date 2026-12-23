// Banco descartável exclusivo: nunca lê .env nem usa o banco da loja.
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const name='estoque-audit-'+randomBytes(6).toString('hex');
const password=randomBytes(24).toString('hex');
const origin='http://localhost:3001';
let api,created=false;
const docker=(...args)=>execFileSync('docker',args,{encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
try {
  docker('run','--rm','-d','--name',name,'-e','POSTGRES_PASSWORD='+password,'-e','POSTGRES_DB=audit','-p','127.0.0.1::5432','postgres:16-alpine');created=true;
  let ready=false;
  for(let i=0;i<60;i++){try{docker('exec',name,'pg_isready','-U','postgres');ready=true;break;}catch{await delay(500);}}
  assert(ready,'PostgreSQL não ficou pronto');
  const dbPort=docker('port',name,'5432/tcp').split(':').at(-1);
  const socket=createServer().listen(0,'127.0.0.1');await once(socket,'listening');
  const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
  const env={...process.env,DATABASE_URL:`postgresql://postgres:${password}@127.0.0.1:${dbPort}/audit`,ADMIN_EMAIL:'audit@example.test',ADMIN_PASSWORD:password,ALLOW_INTEGRATION_TESTS:'true',NODE_ENV:'development',FRONTEND_ORIGIN:origin,PORT:String(port)};
  for(const task of ['db:migrate','db:seed','test:integration'])execFileSync('npm',['--prefix','api','run',task],{cwd:root,env,stdio:'inherit'});
  api=spawn(process.execPath,['api/dist/main.js'],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  // Drena logs sem imprimir dados de requisição ou credenciais.
  let logs='';api.stdout.on('data',chunk=>{logs+=chunk});api.stderr.on('data',chunk=>{logs+=chunk});
  const base=`http://127.0.0.1:${port}/api`;
  ready=false;
  for(let i=0;i<60;i++){try{if((await fetch(base+'/health')).ok){ready=true;break;}}catch{}if(api.exitCode!==null)throw new Error(logs);await delay(250);}
  assert(ready,'API não ficou pronta');
  const req=(path,body,extra={})=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{Origin:origin,'Content-Type':'application/json',...extra.headers},...extra,...(body===undefined?{}:{body:JSON.stringify(body)})});
  assert.equal((await req('/products')).status,401);
  assert.equal((await req('/products/filters')).status,401);
  assert.equal((await fetch(base+'/auth/login',{method:'POST',headers:{Origin:'https://evil.example','Content-Type':'application/json'},body:'{}'})).status,403);
  const login=await req('/auth/login',{email:env.ADMIN_EMAIL,password});assert.equal(login.status,201);
  const cookie=login.headers.get('set-cookie');assert(cookie.includes('HttpOnly'));assert(cookie.includes('SameSite=Strict'));
  const headers={Origin:origin,'Content-Type':'application/json',Cookie:cookie.split(';')[0]};
  const productResponse=await req('/products',{name:'Camiseta',color:' Azul ',size:' M ',cost:'10',price:'20'},{headers});assert.equal(productResponse.status,201);
  const product=await productResponse.json();
  assert.equal(product.color,'Azul');assert.equal(product.size,'M');
  const filtered=await fetch(base+'/products?color=azul&size=m&search=Camiseta',{headers});
  assert.equal(filtered.status,200);assert.deepEqual((await filtered.json()).map(row=>row.id),[product.id]);
  const options=await fetch(base+'/products/filters',{headers});assert.equal(options.status,200);
  assert.deepEqual(await options.json(),{colors:['Azul'],sizes:['M']});
  assert.equal((await fetch(base+'/products?color='+('x'.repeat(61)),{headers})).status,400);
  assert.equal((await req('/products/'+product.id,{color:null},{method:'PATCH',headers})).status,400);
  assert.equal((await req('/products/'+product.id,{name:null},{method:'PATCH',headers})).status,400);
  assert.equal((await req('/products',{name:'X',cost:'10',price:'20',quantity:999},{headers})).status,400);
  assert.equal((await fetch(base+'/products',{method:'POST',headers,body:'{invalid'})).status,400);
  assert.equal((await req('/products',{name:'x'.repeat(70000)},{headers})).status,413);
  assert.equal((await fetch(base+'/products',{method:'POST',headers:{...headers,'Content-Encoding':'gzip'},body:'invalid'})).status,415);
  const dashboard=await fetch(base+'/dashboard',{headers});assert.equal(dashboard.status,200);assert.equal(dashboard.headers.get('cache-control'),'no-store');
  assert.equal((await req('/auth/logout',{},{headers})).status,201);
  assert.equal((await fetch(base+'/products',{headers})).status,401);
  let last;
  for(let i=0;i<6;i++)last=await req('/auth/login',{email:env.ADMIN_EMAIL,password:'incorrect'});
  assert.equal(last.status,429);
  console.log('HTTP: autorização, CSRF, cookie, null, mass assignment, parser, limites, cache e logout passaram.');
} finally {
  if(api&&api.exitCode===null){api.kill('SIGTERM');await once(api,'exit');}
  if(created)docker('rm','-f',name);
}
