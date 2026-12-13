import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../api/index.js';

const id=i=>'aaaaaaaa-1111-4111-8111-'+String(i).padStart(12,'0');
const created='2026-01-01T00:00:00Z';
const payment=(i,status='pending',amount_tzs=25000)=>({id:id(i+100),status,provider_reference:'synthetic-ref-'+i,amount_tzs,currency:'TZS'});
const order=(i,status='pending',p=null)=>({id:id(i),status,created_at:created,amount_tzs:25000,currency:'TZS',
 verification_test:false,payment:p,customer_phone:'private-phone',customer_email:'private@example.invalid',checkout_secret_hash:'private'});
const request=(suffix='',token='admin')=>app.fetch(new Request('https://store.test/api?action=admin-payment-reconciliation'+suffix,{headers:token?{Authorization:'Bearer '+token}:{}}));
async function fixture(fn,{admin=true,active=true,pages={}}={}){
 const env={SUPABASE_URL:'https://db.test',SUPABASE_PUBLISHABLE_KEY:'test-public',SUPABASE_SERVICE_ROLE_KEY:'test-service'};
 const prev=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 const fetchOrig=globalThis.fetch,calls=[];
 globalThis.fetch=async(input,opts={})=>{
   const u=new URL(input);assert.equal(u.hostname,'db.test');assert.ok(!opts.method||opts.method==='GET');calls.push(u);
   let value;
   if(u.pathname==='/auth/v1/user')value={id:id(50),email_confirmed_at:created};
   else if(u.pathname==='/rest/v1/ebook_admins')value=admin?[{user_id:id(50)}]:[];
   else if(u.pathname==='/rest/v1/akili_profiles')value=[{status:active?'active':'restricted'}];
   else if(u.pathname==='/rest/v1/ebook_orders'){
     assert.equal(u.searchParams.get('verification_test'),'eq.false');
     assert.equal(u.searchParams.get('order'),'id.asc');
     assert.match(u.searchParams.get('created_at'),/^lte\./);
     assert.doesNotMatch(u.searchParams.get('select'),/customer|checkout_secret|user_id/);
     value=pages[u.searchParams.get('id')||'initial']??[];
   }else throw Error('Unexpected outbound request');
   return new Response(JSON.stringify(value),{headers:{'Content-Type':'application/json'}});
 };
 try{await fn(calls);}finally{globalThis.fetch=fetchOrig;for(const[k,v]of Object.entries(prev)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
}

test('read-only admin reconciliation classifies local evidence without exposing private values',async()=>fixture(async()=>{
 const res=await request();assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store');
 const body=await res.json();assert.equal(body.scanned,7);assert.equal(body.minimum_age_minutes,15);assert.equal(body.next_cursor,id(7));
 assert.deepEqual(body.issues.map(r=>r.issue),['missing_reference','pending_provider_check','amount_mismatch','status_mismatch']);
 assert.equal(body.issues[0].reference_recorded,false);assert.equal(body.issues[1].reference_recorded,true);
 assert.doesNotMatch(JSON.stringify(body),/private|synthetic-ref/);
},{pages:{initial:[order(1),order(2,'pending',payment(2)),order(3,'paid',payment(3,'completed',999)),
 order(4,'pending',[payment(4,'completed')]),order(5,'paid',payment(5,'completed')),order(6,'expired',payment(6,'expired')),order(7,'failed',payment(7,'voided'))]}}));

test('reader, restricted admin and anonymous sessions cannot query reconciliation records',async()=>{
 for(const options of [{admin:false},{active:false}])await fixture(async calls=>{
   assert.equal((await request()).status,403);assert.equal((await request('',null)).status,401);
   assert.equal(calls.some(u=>u.pathname==='/rest/v1/ebook_orders'),false);
 },options);
});

test('short result pages preserve the cursor; invalid and repeated cursors fail closed',async()=>fixture(async calls=>{
 assert.equal((await request('&after=invalid')).status,400);
 assert.equal(calls.some(u=>u.pathname==='/rest/v1/ebook_orders'),false);
 const page=await (await request('&after='+id(1))).json();assert.equal(page.next_cursor,id(2));
 const last=await (await request('&after='+id(2))).json();assert.equal(last.next_cursor,null);
 assert.equal((await request('&after='+id(3))).status,502);
},{pages:{['gt.'+id(1)]:[order(2)],['gt.'+id(3)]:[order(3)]}}));
