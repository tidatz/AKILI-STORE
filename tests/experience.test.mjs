import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../api/index.js';
import {PDFDocument} from 'pdf-lib';
import {emailAccess,sha} from '../netlify/lib.mjs';
import {appearance} from '../netlify/experience.mjs';
import {publicBookLink,shareBook} from '../public/share.js';
const actor='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',bookId='33333333-3333-4333-8333-333333333333',orderId='44444444-4444-4444-8444-444444444444';
const secret='a'.repeat(64),token='b'.repeat(64);
const readerSource=await PDFDocument.create();readerSource.addPage();const readerPdf=await readerSource.save();
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json'}});
const req=(a,b,auth=true)=>app.fetch(new Request('https://store.test/api?action='+a,{method:b?'POST':'GET',headers:{...(auth?{Authorization:'Bearer qa'}:{}),...(b?{'Content-Type':'application/json'}:{})},...(b?{body:JSON.stringify(b)}:{})}));
async function fixture(run,{admin=false,manual=false,paid=false,owner=null,revoked=false,deleted=false,restricted=false,overrides={}}={}){
 const original=global.fetch,env={SUPABASE_URL:'https://db.test',SUPABASE_PUBLISHABLE_KEY:'public-test',SUPABASE_SERVICE_ROLE_KEY:'server-test',SITE_URL:'https://store.test'},prev=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 const calls=[];global.fetch=async(input,opts={})=>{
   const u=new URL(input),path=u.pathname;calls.push({path,query:u.search,opts});let data;
   if(overrides[path])data=await overrides[path](u,opts);
   else if(path==='/auth/v1/user')data={id:actor,email:'qa@example.invalid',email_confirmed_at:'2026-01-01',user_metadata:{role:'admin'}};
   else if(path==='/rest/v1/akili_profiles')data=[{user_id:actor,email:'qa@example.invalid',display_name:'QA',role:'reader',status:restricted?'restricted':'active',deleted_at:deleted?'2026-01-01':null}];
   else if(path==='/rest/v1/ebook_admins')data=admin?[{user_id:actor}]:[];
   else if(path==='/rest/v1/akili_book_grants')data=manual?[{user_id:actor,book_id:bookId,revoked_at:null}]:[];
   else if(path==='/rest/v1/akili_entitlements')data=paid&&!revoked?[{user_id:actor,book_id:bookId,order_id:orderId}]:[];
   else if(path==='/rest/v1/ebook_orders')data=[{id:orderId,user_id:owner,book_id:bookId,status:paid?'paid':'pending',checkout_secret_hash:sha(secret),customer_email:'guest@example.invalid',amount_tzs:500}];
   else if(path==='/rest/v1/ebook_books')data=[{id:bookId,title:'Title " & <Book>',slug:'kitabu-cha-maarifa',author_name:'QA',price_tzs:500,status:'published',cover_path:'cover.webp',pdf_path:'private/full.pdf',preview_path:'private/sample.pdf'}];
   else if(path==='/rest/v1/ebook_access_tokens')data=[{order_id:orderId,revoked_at:null,expires_at:'2099-01-01'}];
   else if(path.startsWith('/storage/v1/object/sign/')&&opts.method==='POST')data={signedURL:path.replace('/storage/v1','')+'?token=mock-signed-only'};
   else if(path.startsWith('/storage/v1/object/sign/'))return new Response(readerPdf,{headers:{'Content-Type':'application/pdf'}});
   else if(path.startsWith('/storage/v1/object/ebook-reader-cache/'))data={Key:path};
   else if(path.startsWith('/rest/v1/rpc/'))data=true;
   else data=[];
   return data instanceof Response?data:json(data);
 };
 try{await run(calls);}finally{global.fetch=original;for(const[k,v]of Object.entries(prev)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
}
test('manual access opens a private book and appears in the library without a paid order or financial insert',async()=>fixture(async calls=>{
 const r=await req('market-access',{bookId});assert.equal(r.status,200);assert.equal((await r.json()).slug,'kitabu-cha-maarifa');
 assert.equal((await (await req('market-library')).json()).books[0].access_source,'admin');
 assert.equal(calls.some(c=>c.path==='/rest/v1/ebook_orders'&&c.opts.method==='POST'),false);
 assert.equal(calls.some(c=>c.path==='/rest/v1/ebook_access_events'&&c.opts.method==='POST'),false);
 assert.ok(calls.some(c=>c.path==='/rest/v1/akili_audit_logs'&&c.opts.method==='POST'));
},{manual:true}));
test('deleted and restricted accounts cannot read books or use legacy admin functions',async()=>{
 for(const state of [{deleted:true},{restricted:true}])await fixture(async calls=>{
   assert.equal((await req('market-access',{bookId})).status,403);assert.equal((await req('admin-snippe-health')).status,403);
   assert.equal(calls.some(c=>c.path.startsWith('/storage/')),false);
 },{...state,admin:true,paid:true,owner:actor});
});
test('guest receipt requires its strong checkout capability and never exposes private paths',async()=>fixture(async calls=>{
 const r=await req('receipt',{orderId,clientSecret:secret},false);assert.equal(r.status,200);const v=await r.json();assert.equal(v.order.account_bound,false);assert.equal(v.book.pdf_path,undefined);
 assert.equal((await req('receipt',{orderId,clientSecret:'wrong'},false)).status,401);
 assert.equal((await req('claim',{orderId,clientSecret:'wrong'},false)).status,403);
 assert.equal(calls.some(c=>c.path.startsWith('/storage/')),false);
},{paid:true}));
test('pending guest purchases never produce a full PDF token',async()=>fixture(async calls=>{
 assert.equal((await req('claim',{orderId,clientSecret:secret},false)).status,403);
 assert.equal(calls.some(c=>c.path==='/rest/v1/ebook_access_tokens'),false);
}));
test('a revoked account entitlement blocks old capability tokens and prevents minting replacements',async()=>fixture(async calls=>{
 assert.equal((await req('access',{token},false)).status,403);assert.equal((await req('claim',{orderId,clientSecret:secret},false)).status,403);
 assert.equal(calls.some(c=>c.path.startsWith('/storage/')),false);
},{paid:true,owner:actor,revoked:true}));
test('a signed-in buyer cannot use a receipt belonging to another buyer',async()=>fixture(async()=>{
 assert.equal((await req('receipt',{orderId})).status,403);
},{paid:true,owner:other}));
test('readers cannot change roles, accounts, access or create author links',async()=>fixture(async calls=>{
 for(const action of ['market-admin-role','market-admin-account','market-admin-access','market-admin-author-link','market-admin-access-list'])assert.equal((await req(action,{userId:other,role:'admin',operation:'delete',bookId,grant:true})).status,403);
 assert.equal(calls.some(c=>c.path.startsWith('/rest/v1/rpc/')),false);
}));
test('admin role changes use the verified actor and reject the last active admin demotion',async()=>fixture(async calls=>{
 assert.equal((await req('market-admin-role',{userId:actor,role:'reader'})).status,409);
 const r=await req('market-admin-role',{userId:other,role:'author',actor:other});assert.equal(r.status,200);
 const body=JSON.parse(calls.find(c=>c.path==='/rest/v1/rpc/akili_manage_user').opts.body);assert.equal(body.p_actor,actor);assert.equal(body.p_user,other);assert.equal(body.p_value,'author');
},{admin:true}));
test('admins cannot delete or suspend themselves and access grants never change payment state',async()=>fixture(async calls=>{
 for(const operation of ['restricted','delete'])assert.equal((await req('market-admin-account',{userId:actor,operation})).status,409);
 assert.equal((await req('market-admin-access',{userId:other,bookId,grant:true})).status,200);
 assert.equal(calls.some(c=>c.path==='/rest/v1/ebook_orders'&&c.opts.method==='PATCH'),false);
 const value=JSON.parse(calls.find(c=>c.path==='/rest/v1/rpc/akili_manage_book_access').opts.body);assert.equal(value.p_actor,actor);assert.equal(value.p_grant,true);
},{admin:true}));
test('author link acceptance hashes the token and cannot grant admin from user input',async()=>fixture(async calls=>{
 assert.equal((await req('market-accept-author-link',{token,role:'admin'})).status,200);
 const value=JSON.parse(calls.find(c=>c.path==='/rest/v1/rpc/akili_accept_author_link').opts.body);assert.deepEqual(value,{p_user:actor,p_hash:sha(token)});
 assert.equal((await req('market-accept-author-link',{token:'invalid'})).status,400);
}));
test('expired, exhausted and revoked author links cannot be offered for registration',async()=>{
 for(const data of [{expires_at:'2000-01-01',uses:0,use_limit:1},{expires_at:'2099-01-01',uses:1,use_limit:1},{expires_at:'2099-01-01',revoked_at:'2026-01-01',uses:0,use_limit:1}])await fixture(async()=>assert.equal((await req('author-link',{token},false)).status,410),{overrides:{'/rest/v1/akili_author_links':()=>[data]}});
});
test('appearance accepts only the six designs and three modes',()=>{
 for(const design of ['classic','monochrome','glass','illustrative','soft','skeuomorphic'])for(const mode of ['normal','light','dark'])assert.deepEqual(appearance({design,mode}),{design,mode});
 for(const value of [{design:'evil',mode:'dark'},{design:'glass',mode:'javascript:'},null,[]])assert.throws(()=>appearance(value));
});
test('personal preferences are temporary and never replace the admin store default or profile',async()=>fixture(async calls=>{
 const r=await req('market-preferences',{design:'glass',mode:'dark',role:'admin',userId:other});assert.equal(r.status,200);const value=await r.json();assert.equal(value.temporary,true);assert.equal(value.expires_in,1800);assert.deepEqual(value.appearance,{design:'glass',mode:'dark'});
 assert.equal(calls.some(c=>c.opts.method==='PATCH'),false);
 assert.equal((await req('market-preferences',{design:'evil',mode:'dark'})).status,400);
}));
test('public book previews include an escaped book name and cover, without private PDF URLs or buyer data',async()=>fixture(async()=>{
 const r=await req('book-page&slug=kitabu-cha-maarifa',null,false);assert.equal(r.status,200);const html=await r.text();assert.ok(html.includes('Title &quot; &amp; &lt;Book&gt; | AKILI STORE'));
 assert.ok(html.includes('https://store.test/book/kitabu-cha-maarifa'));assert.ok(html.includes('property="og:image"'));assert.equal(html.includes('private/full.pdf'),false);assert.equal(html.includes('guest@example.invalid'),false);
}));
test('sharing always creates a public named book link, even from a private reader token URL',async()=>{
 const l=Object.getOwnPropertyDescriptor(globalThis,'location'),n=Object.getOwnPropertyDescriptor(globalThis,'navigator');const shares=[];
 Object.defineProperty(globalThis,'location',{configurable:true,value:{origin:'https://store.test',href:'https://store.test/reader.html?token=private&ref=unrelated&campaign=other'}});
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{writeText:async url=>shares.push(url)}}});
 try{const b={slug:'kitabu-cha-maarifa',title:'Maarifa'};assert.equal(publicBookLink(b.slug),'https://store.test/book/kitabu-cha-maarifa');assert.equal((await shareBook(b)).copied,true);assert.deepEqual(shares,['https://store.test/book/kitabu-cha-maarifa']);assert.throws(()=>publicBookLink('../reader.html'));}
 finally{for(const[k,d]of [['location',l],['navigator',n]]){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}}
});

test('paid guest claims and opens protected book without login, using the persisted capability',async()=>{
 let saved;
 await fixture(async calls=>{
   const claimed=await req('claim',{orderId,clientSecret:secret},false);
   assert.equal(claimed.status,200);
   const {token:issued}=await claimed.json();
   assert.ok(/^[0-9a-f]{64}$/.test(issued));assert.equal(saved.token_hash,sha(issued));
   const opened=await req('access',{token:issued,purpose:'read'},false);
   assert.equal(opened.status,200);
   const page=await opened.json();
   assert.equal(page.protected,true);
   assert.match(page.url,/ebook-reader-cache\//);
   assert.ok(!page.url.includes('private/full.pdf'));
   assert.equal(calls.filter(c=>c.path==='/rest/v1/ebook_access_events'&&c.opts.method==='POST').length,1);
   assert.equal(calls.some(c=>c.path==='/auth/v1/user'),false);
 },{paid:true,overrides:{'/rest/v1/ebook_access_tokens':(url,opts)=>{
   if(opts.method==='POST'){saved=JSON.parse(opts.body);return [saved];}
   return saved&&url.searchParams.get('token_hash')==='eq.'+saved.token_hash?[saved]:[];
 }}});
});

const walletId=i=>'dddddddd-dddd-4ddd-8ddd-'+String(i).padStart(12,'0');
const walletPage=(url,entries,cap=500)=>entries.map((entry,index)=>({id:walletId(index+1),...entry})).filter(row=>row.id>(url.searchParams.get('id')||'').replace(/^gt\./,'')).slice(0,cap);

test('author dashboard lists own titles and paid activity only for their book scope',async()=>fixture(async calls=>{
 const r=await req('market-author-data');assert.equal(r.status,200);
 const data=await r.json();
 assert.deepEqual(data.books.map(b=>b.id),[bookId]);
 assert.deepEqual(data.customerOrders.map(o=>o.book_id),[bookId]);
 assert.ok(calls.some(c=>c.path==='/rest/v1/akili_ledger'&&c.query.includes('author_id=eq.'+actor)));
},{overrides:{
 '/rest/v1/akili_profiles':()=>[{user_id:actor,email:'author@example.invalid',display_name:'QA author',role:'author',status:'active'}],
 '/rest/v1/ebook_books':url=>{assert.equal(url.searchParams.get('author_id'),'eq.'+actor);return [{id:bookId,author_id:actor,title:'My test title',status:'published'}];},
 '/rest/v1/ebook_orders':url=>{assert.equal(url.searchParams.get('book_id'),'in.('+bookId+')');return [{id:orderId,book_id:bookId,status:'paid',amount_tzs:500}];},
 '/rest/v1/akili_ledger':url=>{assert.equal(url.searchParams.get('author_id'),'eq.'+actor);return walletPage(url,[{account:'author',order_id:orderId,amount_tzs:500}]);}
}}));

test('author wallet counts linked and independent adjustments and reversals exactly once',async()=>fixture(async()=>{
 const result=await req('market-author-data');assert.equal(result.status,200);
 const {ledger,balance}=await result.json();
 assert.equal(ledger.length,1);
 assert.equal(ledger[0].order_id,orderId);
 assert.equal(ledger[0].amount_tzs,26000);
 assert.deepEqual(balance,{earned:27500,available:2500,pending:10000,withdrawn:13000});
},{overrides:{
 '/rest/v1/akili_profiles':()=>[{user_id:actor,role:'author',status:'active'}],
 '/rest/v1/akili_ledger':url=>{
  assert.equal(url.searchParams.get('author_id'),'eq.'+actor);
  const fields=url.searchParams.get('select').split(',');
  return walletPage(url,[
   {order_id:orderId,account:'author',amount_tzs:25000},
   {order_id:orderId,account:'author_adjustment',amount_tzs:3000},
   {order_id:orderId,account:'author_reversal',amount_tzs:2000},
   {order_id:null,account:'author_adjustment',amount_tzs:2000},
   {order_id:bookId,account:'author_reversal',amount_tzs:500}
  ]).map(x=>Object.fromEntries(Object.entries({...x,created_at:'2026-12-09T00:00:00Z'}).filter(([key])=>fields.includes(key))));
 },
 '/rest/v1/akili_withdrawals':url=>{
  assert.equal(url.searchParams.get('user_id'),'eq.'+actor);
  return walletPage(url,[{status:'pending',amount_tzs:10000,fee_tzs:2000},{status:'paid',amount_tzs:15000,fee_tzs:2000},{status:'declined',amount_tzs:10000,fee_tzs:2000}]);
 }
}}));

test('wallet scans past both the requested page size and a smaller withdrawal row cap',async()=>fixture(async calls=>{
 const response=await req('market-author-data');
 assert.equal(response.status,200);
 assert.deepEqual((await response.json()).balance,{earned:10050,available:10010,pending:10,withdrawn:26});
 for(const [table,pageCount,ownerField] of [['akili_ledger',4,'author_id'],['akili_withdrawals',4,'user_id']]){
   const queries=calls.filter(c=>c.path==='/rest/v1/'+table).map(c=>new URLSearchParams(c.query));
   assert.equal(queries.length,pageCount);
   assert.ok(queries.every(q=>q.get(ownerField)==='eq.'+actor&&q.get('order')==='id.asc'));
   assert.ok(queries.slice(1).every(q=>q.get('id')?.startsWith('gt.')));
 }
},{overrides:{
 '/rest/v1/akili_profiles':()=>[{user_id:actor,role:'author',status:'active'}],
 '/rest/v1/akili_ledger':url=>walletPage(url,Array.from({length:1005},()=>({account:'author_adjustment',amount_tzs:10}))),
 '/rest/v1/akili_withdrawals':url=>walletPage(url,[
   {status:'pending',amount_tzs:10,fee_tzs:2},{status:'paid',amount_tzs:30,fee_tzs:4},
   {status:'declined',amount_tzs:90,fee_tzs:2}
 ],1)
}}));

test('wallet refuses to display a partial balance when a later page repeats',async()=>fixture(async()=>{
 const response=await req('market-author-data');
 assert.equal(response.status,502);
 assert.equal((await response.json()).balance,undefined);
},{overrides:{
 '/rest/v1/akili_profiles':()=>[{user_id:actor,role:'author',status:'active'}],
 '/rest/v1/akili_ledger':()=>[{id:walletId(1),account:'author_adjustment',amount_tzs:10}]
}}));

test('admin balance snapshot reads all scoped pages without changing money',async()=>fixture(async calls=>{
 const response=await req('market-admin-author-balance',{userId:other});
 assert.equal(response.status,200);
 const {earned,available,reserved,withdrawn}=await response.json();
 assert.deepEqual({earned,available,reserved,withdrawn},{earned:28000,available:18000,reserved:10000,withdrawn:8000});
 assert.equal(calls.filter(c=>c.path.startsWith('/rest/v1/')&&c.opts.method==='POST').length,0);
},{admin:true,overrides:{
 '/rest/v1/akili_profiles':url=>[{user_id:url.searchParams.get('user_id')==='eq.'+other?other:actor,role:'author',status:'active'}],
 '/rest/v1/akili_ledger':url=>{
   assert.equal(url.searchParams.get('author_id'),'eq.'+other);
   return walletPage(url,[{account:'author',amount_tzs:30000},{account:'author_reversal',amount_tzs:2000}],1);
 },
 '/rest/v1/akili_withdrawals':url=>{
   assert.equal(url.searchParams.get('user_id'),'eq.'+other);
   return walletPage(url,[{status:'paid',amount_tzs:10000,fee_tzs:2000},{status:'declined',amount_tzs:9000,fee_tzs:2000}],1);
 }
}}));

test('author activity includes only their own paid titles, returns no buyer contacts, and paginates',async()=>{
 const createdAt='2026-12-08T21:30:00.123456+00:00';
 const id=i=>'44444444-4444-4444-8444-'+String(i).padStart(12,'0');
 const order=(i,a=actor)=>({id:id(i),book_id:bookId,amount_tzs:500,created_at:createdAt,customer_email:'do-not-expose@example.invalid',ebook_books:{id:bookId,title:'My title',author_id:a}});
 let second=false;
 await fixture(async()=>{
  const res=await req('market-author-activity',{});assert.equal(res.status,200);
  const a=await res.json();assert.equal(a.sales.length,25);
  assert.deepEqual(Object.keys(a.sales[0]),['id','book_id','title','amount_tzs','paid_at']);
  assert.equal(a.next,createdAt+'|'+id(24));
  second=true;const res2=await req('market-author-activity',{before:a.next});assert.equal(res2.status,200);
  const b=await res2.json();assert.deepEqual(b.sales.map(x=>x.id),[id(25)]);assert.equal(b.next,null);
 },{overrides:{
  '/rest/v1/akili_profiles':()=>[{user_id:actor,email:'author@example.invalid',display_name:'QA author',role:'author',status:'active'}],
  '/rest/v1/ebook_orders':url=>{
   assert.equal(url.searchParams.get('ebook_books.author_id'),'eq.'+actor);
   assert.equal(url.searchParams.get('status'),'eq.paid');
   assert.equal(url.searchParams.get('verification_test'),'eq.false');
   assert.equal(url.searchParams.get('limit'),'26');
   if(second){assert.ok(url.searchParams.get('or').includes(createdAt));return [order(25)];}
   return [...Array.from({length:26},(_,i)=>order(i)),order(100,other)];
  }
 }});
});
test('a reader cannot open author-only sales activity',async()=>fixture(async calls=>{
 assert.equal((await req('market-author-activity',{})).status,403);
 assert.ok(!calls.some(c=>c.path==='/rest/v1/ebook_orders'));
}));

test('a paid guest can reopen emailed protected reading after checkout closes, and retries keep the same link',async()=>{
 const env={RESEND_API_KEY:'fixture-only',EMAIL_FROM:'store@example.invalid',GUEST_READER_EMAIL_SECRET:'ce'.repeat(32)};
 const savedEnv=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 const sent=[];let persisted;
 try{
  await fixture(async calls=>{
   const paid={id:orderId,status:'paid',book_id:bookId,paid_at:new Date().toISOString(),customer_email:'guest@example.invalid'};
   assert.equal(await emailAccess({...paid,status:'pending'}),false);
   assert.equal(await emailAccess(paid),true);
   assert.equal(await emailAccess(paid),true);
   assert.deepEqual(sent[0],sent[1]);
   const link=new URL(sent[0].body.text.match(/https:\/\/store\.test\/reader\.html#token=[a-f0-9]{64}/)[0]);
   assert.equal(link.search,'');
   const t=new URLSearchParams(link.hash.slice(1)).get('token');
   assert.equal(persisted.token_hash,sha(t));assert.equal(JSON.stringify(persisted).includes(t),false);
   const opened=await req('access',{token:t,purpose:'read'},false);assert.equal(opened.status,200);
   assert.equal((await opened.json()).protected,true);
   assert.equal(calls.some(c=>c.path==='/auth/v1/user'),false);
   persisted.revoked_at=new Date().toISOString();
   assert.equal((await req('access',{token:t,purpose:'read'},false)).status,403);
   assert.equal(await emailAccess(paid,true),true);
   assert.match(sent[2].body.text,/\/my-library/);assert.doesNotMatch(sent[2].body.text,/#token=/);
  },{paid:true,overrides:{
   '/emails':(_u,o)=>{sent.push({body:JSON.parse(o.body),key:o.headers['Idempotency-Key']});return {id:'mock-mail'};},
   '/rest/v1/ebook_access_tokens':(u,o)=>{
    if(o.method==='POST'){persisted??=JSON.parse(o.body);return [];}
    return persisted&&u.searchParams.get('token_hash')==='eq.'+persisted.token_hash?[persisted]:[];
   }
  }});
 }finally{for(const [k,v] of Object.entries(savedEnv)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
});

test('admin balance write is explicit and sends one RPC with the authenticated actor and stale-write guard',async()=>fixture(async calls=>{
 const values={userId:other,target_balance_tzs:'27000',expected_balance_tzs:28000,reason:'Ledger reconciliation',operation_id:orderId,actor:other};
 const response=await req('market-admin-author-balance',values);
 assert.equal(response.status,200);
 assert.deepEqual(await response.json(),{saved:true,balance:27000,delta:-1000,unchanged:false});
 const posts=calls.filter(c=>c.opts.method==='POST');
 assert.equal(posts.length,1);
 assert.equal(posts[0].path,'/rest/v1/rpc/akili_adjust_author_balance');
 assert.deepEqual(JSON.parse(posts[0].opts.body),{p_actor:actor,p_author:other,p_target:27000,p_expected:28000,p_reason:'Ledger reconciliation',p_operation:orderId});
},{admin:true,overrides:{'/rest/v1/rpc/akili_adjust_author_balance':()=>({saved:true,balance:27000,delta:-1000,unchanged:false})}}));

test('admin balance rejects invalid, non-admin and stale submissions without a direct ledger write',async()=>{
 const action='market-admin-author-balance';
 const v={userId:other,target_balance_tzs:'9000',expected_balance_tzs:10000,reason:'Ledger reconciliation',operation_id:orderId};
 await fixture(async calls=>{
  assert.equal((await req(action,v)).status,403);
  assert.equal(calls.some(c=>c.path.startsWith('/rest/v1/rpc/')),false);
 });
 for(const error of ['stale','reserved'])await fixture(async calls=>{
  assert.equal((await req(action,{...v,target_balance_tzs:null})).status,400);
  assert.equal((await req(action,{...v,expected_balance_tzs:false})).status,400);
  assert.equal((await req(action,v)).status,409);
  assert.equal(calls.filter(c=>c.opts.method==='POST').length,1);
  assert.equal(calls.some(c=>c.path==='/rest/v1/akili_ledger'),false);
 },{admin:true,overrides:{'/rest/v1/rpc/akili_adjust_author_balance':()=>({error})}});
});

test('admin can restrict and reactivate another user, but reader cannot, and actor is verified',async()=>{
 for(const admin of [false,true])await fixture(async calls=>{
  for(const operation of ['restricted','active']){
   const r=await req('market-admin-account',{userId:other,operation,actor:other});
   assert.equal(r.status,admin?200:403);
  }
  const writes=calls.filter(c=>c.path.endsWith('/rpc/akili_manage_user'));
  assert.equal(writes.length,admin?2:0);
  for(const c of writes){const b=JSON.parse(c.opts.body);assert.equal(b.p_actor,actor);assert.equal(b.p_user,other);assert.equal(b.p_operation,'account');}
 },{admin});
});

test('author activity excludes unpaid orders and buyer contacts even if upstream returns extra fields',async()=>fixture(async calls=>{
 const r=await req('market-author-data');assert.equal(r.status,200,await r.clone().text());
 const {customerOrders}=await r.json();assert.equal(customerOrders.length,1);
 assert.equal(customerOrders[0].id,orderId);
 for(const key of ['customer_name','customer_email','customer_phone'])assert.equal(customerOrders[0][key],undefined);
 const q=new URLSearchParams(calls.find(c=>c.path.endsWith('/ebook_orders')).query);
 assert.equal(q.get('status'),'eq.paid');assert.equal(q.get('verification_test'),'eq.false');assert.doesNotMatch(q.get('select'),/customer_/);
},{overrides:{
 '/rest/v1/akili_profiles':()=>[{user_id:actor,role:'author',status:'active'}],
 '/rest/v1/ebook_books':()=>[{id:bookId,author_id:actor,status:'published'}],
 '/rest/v1/ebook_orders':()=>[
 {id:orderId,book_id:bookId,status:'paid',customer_email:'private@example.invalid',customer_name:'Private',customer_phone:'123'},
 {id:other,book_id:bookId,status:'pending'},
 {id:actor,book_id:other,status:'paid'}
 ]
}}));

test('sales summary paginates all own paid non-test orders and excludes another author and verification transactions',async()=>fixture(async calls=>{
 const resp=await req('market-author-sales-summary');assert.equal(resp.status,200,await resp.clone().text());const d=await resp.json();
 assert.equal(d.order_count,2);assert.equal(d.gross_tzs,12000);assert.equal(d.sales[0].orders,2);
 assert.equal(d.sales[0].book_id,bookId);assert.equal(JSON.stringify(d).includes('private@example.invalid'),false);
 const q=calls.filter(c=>c.path.endsWith('/ebook_orders')).map(c=>new URLSearchParams(c.query));assert.equal(q.length,5);
 assert.ok(q.every(x=>x.get('ebook_books.author_id')==='eq.'+actor&&x.get('status')==='eq.paid'&&x.get('verification_test')==='eq.false'));
},{overrides:{
 '/rest/v1/akili_profiles':()=>[{user_id:actor,role:'author',status:'active'}],
 '/rest/v1/ebook_books':url=>url.searchParams.has('id')?[]:[{id:bookId,author_id:actor,title:'QA title',status:'published'}],
 '/rest/v1/ebook_orders':url=>walletPage(url,[
 {book_id:bookId,amount_tzs:5000,status:'paid',verification_test:false,ebook_books:{id:bookId,author_id:actor}},
 {book_id:bookId,amount_tzs:7000,status:'paid',verification_test:false,ebook_books:{id:bookId,author_id:actor}},
 {book_id:bookId,amount_tzs:19000,status:'paid',verification_test:true,ebook_books:{id:bookId,author_id:actor}},
 {book_id:bookId,amount_tzs:99999,status:'paid',verification_test:false,ebook_books:{id:bookId,author_id:other},customer_email:'private@example.invalid'}
 ],1)
}}));

test('reader cannot request author sales summary or version history without author permission',async()=>fixture(async calls=>{
 assert.equal((await req('market-author-sales-summary')).status,403);
 assert.equal((await req('market-book-versions',{bookId})).status,403);
 assert.equal(calls.some(c=>c.path.endsWith('/akili_product_versions')),false);
}));

test('book history is owner-scoped and protects all storage paths',async()=>{
 for(const author of [actor,other])await fixture(async calls=>{
  const r=await req('market-book-versions',{bookId});
  assert.equal(r.status,author===actor?200:403);
  if(author===actor){
   const d=await r.json();assert.equal(d.versions.length,1);
   assert.equal(d.versions[0].price_tzs,500);
   assert.doesNotMatch(JSON.stringify(d),/private|pdf_path|snapshot|actor_id/);
   assert.ok(calls.some(c=>c.path.endsWith('/akili_product_versions')&&new URLSearchParams(c.query).get('book_id')==='eq.'+bookId));
  }else assert.equal(calls.some(c=>c.path.endsWith('/akili_product_versions')),false);
 },{overrides:{
  '/rest/v1/akili_profiles':()=>[{user_id:actor,role:'author',status:'active'}],
  '/rest/v1/ebook_books':()=>[{id:bookId,author_id:author}],
  '/rest/v1/akili_product_versions':()=>[{id:orderId,book_id:bookId,snapshot:{author_id:actor,price_tzs:500,title:'QA',pdf_path:'private/file.pdf'}},{id:other,book_id:other,snapshot:{author_id:actor,price_tzs:1000}}]
 }});
});

test('paid buyer feedback is pending moderation, manual grant or failed purchase cannot post review',async()=>{
 for(const [paid,manual,expected] of [[true,false,200],[true,true,200],[false,true,403],[false,false,403]])await fixture(async calls=>{
  const r=await req('market-review',{bookId,rating:5,body:'Kitabu kizuri sana',status:'published',user_id:other});
  assert.equal(r.status,expected,await r.clone().text());
  const writes=calls.filter(c=>c.path.endsWith('/akili_reviews')&&c.opts.method==='POST');
  assert.equal(writes.length,expected===200?1:0);
  if(writes.length){const v=JSON.parse(writes[0].opts.body);assert.equal(v.status,'pending');assert.equal(v.user_id,actor);}
 },{paid,manual,owner:actor});
});

test('author profile editing is self-scoped and role/identity fields cannot be overwritten',async()=>fixture(async calls=>{
 const r=await req('market-profile',{display_name:'Jina jipya',phone:'255700000000',bio:'Kuhusu mwandishi',user_id:other,role:'admin',email:'new@example.invalid'});assert.equal(r.status,200);
 const write=calls.find(c=>c.path.endsWith('/akili_profiles')&&c.opts.method==='PATCH'&&JSON.parse(c.opts.body).display_name);
 assert.equal(new URLSearchParams(write.query).get('user_id'),'eq.'+actor);
 assert.deepEqual(JSON.parse(write.opts.body),{display_name:'Jina jipya',phone:'255700000000',bio:'Kuhusu mwandishi'});
}));

test('withdrawal terminal update notifies account owner and rejects repeat or unauthorized writes',async()=>{
 for(const admin of [true,false]){
  let pending=true;
  await fixture(async calls=>{
   const v={id:orderId,status:'paid',reference:'QA-REF-123'};
   const r=await req('market-admin-withdrawal',v);assert.equal(r.status,admin?200:403);
   const retry=await req('market-admin-withdrawal',v);assert.equal(retry.status,admin?409:403);
   const sends=calls.filter(c=>c.path.endsWith('/akili_notifications')&&c.opts.method==='POST');assert.equal(sends.length,admin?1:0);
   if(sends.length){const n=JSON.parse(sends[0].opts.body);assert.equal(n.user_id,other);assert.match(n.body,/limelipwa/);}
  },{admin,overrides:{'/rest/v1/akili_withdrawals':(url,opts)=>{assert.equal(url.searchParams.get('status'),'eq.pending');if(!pending)return [];pending=false;return [{id:orderId,user_id:other,status:'paid'}];}}});
 }
});

test('role based access rejects anonymous, reader and suspended sessions from protected author/admin APIs',async()=>{
 for(const action of ['market-author-sales-summary','market-admin-data','market-author-data']){
  assert.equal((await req(action,null,false)).status,401);
  await fixture(async()=>assert.equal((await req(action)).status,403));
  await fixture(async()=>assert.equal((await req(action)).status,403),{admin:true,restricted:true});
 }
});

test('admin financial summary reads complete scoped records without exporting contacts',async()=>{
 for(const admin of [true,false])await fixture(async calls=>{
  const r=await req('market-admin-financial-summary');assert.equal(r.status,admin?200:403);
  if(!admin){assert.equal(calls.some(c=>c.path.endsWith('/akili_ledger')),false);return;}
  const data=await r.json();assert.equal(data.paid_count,1);assert.equal(data.gross_tzs,12000);
  assert.deepEqual(data.accounts,[{account:'author',amount_tzs:10000},{account:'author_reversal',amount_tzs:1000}]);
  assert.equal(data.withdrawals.find(x=>x.status==='paid').fee_tzs,2000);
  assert.doesNotMatch(JSON.stringify(data),/private@example.invalid/);
 },{admin,overrides:{
 '/rest/v1/ebook_orders':url=>walletPage(url,[{status:'paid',verification_test:false,amount_tzs:12000,customer_email:'private@example.invalid'},{status:'paid',verification_test:true,amount_tzs:500}],1),
 '/rest/v1/akili_ledger':url=>walletPage(url,[{account:'author',amount_tzs:10000},{account:'author_reversal',amount_tzs:1000}],1),
 '/rest/v1/akili_withdrawals':url=>walletPage(url,[{status:'paid',amount_tzs:10000,fee_tzs:2000}],1)
 }});
});

test('author period summary scopes date query to paid own non-test orders and verifies returned dates',async()=>fixture(async calls=>{
 const r=await req('market-author-sales-summary&from=2026-12-15&to=2026-12-15');
 assert.equal(r.status,200,await r.clone().text());const d=await r.json();
 assert.equal(d.order_count,1);assert.equal(d.gross_tzs,5000);
 const q=new URLSearchParams(calls.find(c=>c.path.endsWith('/ebook_orders')).query);
 assert.deepEqual(q.getAll('paid_at'),['gte.2026-12-14T21:00:00.000Z','lt.2026-12-15T21:00:00.000Z']);
 assert.equal(q.get('ebook_books.author_id'),'eq.'+actor);
},{overrides:{
 '/rest/v1/akili_profiles':()=>[{user_id:actor,role:'author',status:'active'}],
 '/rest/v1/ebook_books':url=>url.searchParams.has('id')?[]:[{id:bookId,author_id:actor,title:'QA title',status:'published'}],
 '/rest/v1/ebook_orders':url=>walletPage(url,[
 {book_id:bookId,amount_tzs:5000,status:'paid',verification_test:false,paid_at:'2026-12-14T21:00:00Z',ebook_books:{id:bookId,author_id:actor}},
 {book_id:bookId,amount_tzs:7000,status:'paid',verification_test:false,paid_at:'2026-12-15T21:00:00Z',ebook_books:{id:bookId,author_id:actor}},
 {book_id:bookId,amount_tzs:9000,status:'paid',verification_test:false,paid_at:'2026-12-15T02:00:00Z',ebook_books:{id:bookId,author_id:other}}
 ],1)
}}));
