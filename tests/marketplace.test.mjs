import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../api/index.js';
import {PDFDocument} from 'pdf-lib';
import {sha} from '../netlify/lib.mjs';
const uid='11111111-1111-4111-8111-111111111111';
const other='22222222-2222-4222-8222-222222222222';
const bookId='33333333-3333-4333-8333-333333333333';
const readerSource=await PDFDocument.create();readerSource.addPage();const readerPdf=await readerSource.save();
const originalFetch=global.fetch;
const request=(action,body,token='reader-token')=>app.fetch(new Request('https://store.test/api?action='+action,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}));
async function mock(role,callback,overrides={}){
 const old={SUPABASE_URL:process.env.SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY:process.env.SUPABASE_PUBLISHABLE_KEY,SUPABASE_SERVICE_ROLE_KEY:process.env.SUPABASE_SERVICE_ROLE_KEY,EHUB_AUTHOR_VERIFICATION_SMS_ENABLED:process.env.EHUB_AUTHOR_VERIFICATION_SMS_ENABLED};
 Object.assign(process.env,{SUPABASE_URL:'https://database.test',SUPABASE_PUBLISHABLE_KEY:'public-test',SUPABASE_SERVICE_ROLE_KEY:'server-test',EHUB_AUTHOR_VERIFICATION_SMS_ENABLED:'false'});
 const calls=[];
 global.fetch=async(url,opts={})=>{url=new URL(url);calls.push({path:url.pathname,query:url.search,opts});let result;
  if(overrides[url.pathname])result=await overrides[url.pathname](url,opts);
  else if(url.pathname==='/auth/v1/user')result={id:uid,email:'qa@example.invalid',email_confirmed_at:new Date().toISOString(),user_metadata:{role:'admin'}};
  else if(url.pathname==='/rest/v1/akili_profiles')result=[{user_id:uid,display_name:'QA',email:'qa@example.invalid',role,status:'active'}];
  else if(url.pathname==='/rest/v1/ebook_admins')result=[];
  else if(url.pathname==='/rest/v1/rpc/akili_accept_invitation')result=true;
  else if(url.pathname==='/rest/v1/ebook_books')result=[{id:bookId,author_id:other,title:'Existing book',slug:'existing-book',price_tzs:25000,status:'draft',pdf_path:'private/full.pdf',preview_path:'sample.pdf',cover_path:'cover.png'}];
  else if(url.pathname==='/rest/v1/ebook_site_settings')result=[{site_name:'AKILI STORE'}];
  else if(url.pathname.startsWith('/storage/v1/object/sign/')&&opts.method==='POST')result={signedURL:url.pathname.replace('/storage/v1','')+'?token=mock'};
  else if(url.pathname.startsWith('/storage/v1/object/sign/'))return new Response(readerPdf,{headers:{'Content-Type':'application/pdf'}});
  else if(url.pathname.startsWith('/storage/v1/object/ebook-reader-cache/'))result={Key:url.pathname};
  else result=[];
  if(result instanceof Response)return result;
  return new Response(JSON.stringify(result),{status:200,headers:{'Content-Type':'application/json'}});
 };
 try{await callback(calls);}finally{global.fetch=originalFetch;for(const[k,v]of Object.entries(old)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
}
test('anonymous users cannot enter private library',async()=>{const r=await request('market-library',null,null);assert.equal(r.status,401);});
test('user-editable metadata cannot grant admin permission',async()=>mock('reader',async calls=>{const r=await request('market-admin-data');assert.equal(r.status,403);assert.equal(calls.some(c=>c.path==='/rest/v1/ebook_orders'),false);}));
test('reader cannot create or upload an author product',async()=>mock('reader',async()=>{assert.equal((await request('market-save-book',{title:'Title',slug:'title',price_tzs:5000})).status,403);assert.equal((await request('market-upload',{bookId,kind:'pdf',size:500,mime:'application/pdf'})).status,403);}));
test('author cannot edit another authors product',async()=>mock('author',async calls=>{const r=await request('market-save-book',{id:bookId,title:'Changed',slug:'changed',price_tzs:5000});assert.equal(r.status,403);assert.equal(calls.some(c=>c.opts.method==='PATCH'),false);}));
test('unpaid reader cannot obtain a protected file or write reading progress',async()=>mock('reader',async calls=>{assert.equal((await request('market-access',{bookId})).status,403);assert.equal((await request('market-progress',{bookId,page:1,total_pages:10})).status,403);assert.equal(calls.some(c=>c.path.startsWith('/storage')),false);}));
test('public catalog does not disclose private content paths',async()=>mock('reader',async()=>{const r=await request('catalog',null,null);assert.equal(r.status,200);const text=await r.text();assert.equal(text.includes('private/full.pdf'),false);assert.equal(text.includes('sample.pdf'),false);assert.equal(text.includes('server-test'),false);}));
test('auth user must have a confirmed email before library binding',async()=>mock('reader',async()=>{assert.equal((await request('market-library')).status,403);},{'/auth/v1/user':()=>({id:uid,email:'qa@example.invalid',email_confirmed_at:null})}));
test('revoked or non-paid entitlement never signs the full PDF',async()=>mock('reader',async calls=>{assert.equal((await request('market-access',{bookId})).status,403);assert.equal(calls.some(c=>c.path.startsWith('/storage')),false);},{'/rest/v1/akili_entitlements':()=>[{user_id:uid,book_id:bookId,order_id:other}],'/rest/v1/ebook_orders':()=>[{id:other,user_id:uid,status:'pending'}]}));
test('a verified reader can see and explicitly accept an invitation for their own email',async()=>mock('reader',async calls=>{
 const me=await (await request('market-me')).json();assert.equal(me.user.author_invitation,other);assert.equal(me.user.role,'reader');
 assert.equal((await request('market-accept-email-invite',{id:other})).status,200);
 const rpc=calls.find(c=>c.path==='/rest/v1/rpc/akili_accept_invitation');assert.ok(rpc);assert.equal(JSON.parse(rpc.opts.body).p_user_id,uid);
},{'/rest/v1/akili_author_invitations':()=>[{id:other,email:'qa@example.invalid',token_hash:'test-hash',accepted_at:null,expires_at:'2099-01-01'}]}));
test('a verified reader cannot claim another email invitation or an expired invitation',async()=>{
 for(const invite of [{email:'someone-else@example.invalid',expires_at:'2099-01-01'},{email:'qa@example.invalid',expires_at:'2000-01-01'}])await mock('reader',async calls=>{
  assert.equal((await request('market-accept-email-invite',{id:other})).status,403);assert.equal(calls.some(c=>c.path.includes('/rpc/')),false);
 },{'/rest/v1/akili_author_invitations':()=>[{id:other,token_hash:'test-hash',accepted_at:null,...invite}]});
});
const emailedToken='e'.repeat(64);
const inviteRecord={id:other,email:'QA@example.invalid',token_hash:sha(emailedToken),expires_at:'2099-01-01T00:00:00Z',accepted_at:null};
test('email invite link preserves the verified account and unlocks its author workspace only after confirmation',async()=>{
 let role='reader',invite={...inviteRecord};
 await mock('reader',async calls=>{
  assert.equal((await request('market-author-data')).status,403);
  const response=await request('market-accept-invite',{token:emailedToken,userId:other});
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{accepted:true});
  assert.deepEqual((await (await request('market-me')).json()).user.role,'author');
  assert.equal((await request('market-author-data')).status,200);
  assert.equal((await request('market-accept-invite',{token:emailedToken})).status,403);
  assert.equal(calls.filter(c=>c.path.endsWith('/rpc/akili_accept_invitation')).length,1);
  const lookup=calls.find(c=>c.path.endsWith('/akili_author_invitations'));
  assert.ok(lookup.query.includes('token_hash=eq.'+sha(emailedToken)));
  assert.ok(calls.every(c=>!c.query.includes(emailedToken)&&!String(c.opts.body).includes(emailedToken)));
 },{'/rest/v1/akili_author_invitations':()=>[invite],
    '/rest/v1/akili_profiles':()=>[{user_id:uid,email:'qa@example.invalid',role,status:'active'}],
    '/rest/v1/rpc/akili_accept_invitation':(_url,{body})=>{
     assert.deepEqual(JSON.parse(body),{p_user_id:uid,p_token_hash:sha(emailedToken)});
     role='author';invite={...invite,accepted_at:'2026-01-02'};return true;
    }});
});
test('email invite link handles an expired link, invalid expiry and a different signed-in email without calling redemption',async()=>{
 for(const patch of [{expires_at:'2000-01-01'},{expires_at:'invalid'},{email:'other@example.invalid'}])
  await mock('reader',async calls=>{
   const response=await request('market-accept-invite',{token:emailedToken});
   assert.equal(response.status,403);
   assert.match(JSON.stringify(await response.json()),/Ingia kwa email iliyoalikwa/);
   assert.ok(!calls.some(c=>c.path.includes('/rpc/')));
  },{'/rest/v1/akili_author_invitations':()=>[{...inviteRecord,...patch}]});
});
test('email invitation confirmation does not report success or audit a missing RPC confirmation',async()=>{
 await mock('reader',async calls=>{
  assert.equal((await request('market-accept-email-invite',{id:other})).status,502);
  assert.ok(!calls.some(c=>c.path.endsWith('/akili_audit_logs')));
 },{'/rest/v1/akili_author_invitations':()=>[inviteRecord],'/rest/v1/rpc/akili_accept_invitation':()=>null});
});
test('a paid reader gets their own purchase confirmation without private PDF paths',async()=>mock('reader',async calls=>{
 const r=await request('market-purchase',{orderId:other});assert.equal(r.status,200);const data=await r.json();
 assert.equal(data.order.status,'paid');assert.equal(data.book.id,bookId);assert.equal(data.book.pdf_path,undefined);
 const query=calls.find(c=>c.path==='/rest/v1/ebook_orders').query;assert.ok(query.includes('user_id=eq.'+uid));
 assert.equal(calls.some(c=>c.path.startsWith('/storage/')),false);
},{'/rest/v1/ebook_orders':()=>[{id:other,book_id:bookId,user_id:uid,status:'paid',amount_tzs:25000}],'/rest/v1/akili_entitlements':()=>[{book_id:bookId,user_id:uid,order_id:other}]}));
test('purchase confirmation cannot expose another buyer or an unpaid or revoked PDF',async()=>{
 await mock('reader',async()=>assert.equal((await request('market-purchase',{orderId:other})).status,404),{'/rest/v1/ebook_orders':()=>[{id:other,book_id:bookId,user_id:other,status:'paid'}]});
 await mock('reader',async calls=>{
  const r=await request('market-purchase',{orderId:other});assert.equal(r.status,200);assert.equal((await r.json()).order.status,'pending');
  assert.equal(calls.some(c=>c.path.startsWith('/storage/')),false);
 },{'/rest/v1/ebook_orders':()=>[{id:other,book_id:bookId,user_id:uid,status:'pending'}]});
 await mock('reader',async()=>assert.equal((await request('market-purchase',{orderId:other})).status,403),{'/rest/v1/ebook_orders':()=>[{id:other,book_id:bookId,user_id:uid,status:'paid'}]});
 assert.equal((await request('market-purchase',{orderId:other},null)).status,401);
});
test('a paid buyer library receives a personalized protected reader copy and cannot download the original',async()=>mock('reader',async calls=>{
 for(let i=0;i<2;i++){const r=await request('market-library');assert.equal(r.status,200);const lib=await r.json();assert.equal(lib.books[0].id,bookId);}
 const r=await request('market-access',{bookId,purpose:'read'});assert.equal(r.status,200);const data=await r.json();
 assert.ok(data.url.startsWith('https://database.test/storage/v1/object/sign/ebook-reader-cache/'));assert.equal(data.protected,true);assert.match(data.watermark_ref,/^AKS-/);
 assert.equal((await request('market-access',{bookId,purpose:'download'})).status,403);
 assert.equal(calls.some(c=>c.path.startsWith('/storage/v1/object/ebook-reader-cache/')),true);
},{'/rest/v1/ebook_orders':()=>[{id:other,book_id:bookId,user_id:uid,status:'paid'}],'/rest/v1/akili_entitlements':(url,opts)=>{
 if(opts.method==='POST'&&url.searchParams.get('on_conflict')!=='user_id,book_id')return new Response(JSON.stringify({code:'23505',message:'duplicate key value violates unique constraint akili_entitlements_user_id_book_id_key'}),{status:409});
 return [{book_id:bookId,user_id:uid,order_id:other}];
}}));

test('author withdrawal enforces the minimum and safely repeats the same reservation operation',async()=>mock('author',async calls=>{
 const endpoint='/rest/v1/rpc/akili_reserve_withdrawal_once',operationId=bookId,phone='0712345678';
 assert.equal((await request('market-withdraw',{amount_tzs:9999,phone,operationId})).status,400);
 assert.equal((await request('market-withdraw',{amount_tzs:10000,phone})).status,400);
 assert.equal(calls.some(c=>c.path===endpoint),false);
 for(let i=0;i<2;i++){
  const exact=await request('market-withdraw',{amount_tzs:10000,phone,operationId,userId:other,source:'affiliate'});
  assert.equal(exact.status,200);assert.deepEqual(await exact.json(),{requested:true,id:other});
 }
 const attempts=calls.filter(c=>c.path===endpoint);
 assert.equal(attempts.length,2);
 for(const call of attempts)assert.deepEqual(JSON.parse(call.opts.body),{p_user_id:uid,p_operation_id:operationId,p_amount:10000,p_phone:'255712345678',p_source:'author'});
 assert.ok(!calls.some(c=>c.path.endsWith('/akili_audit_logs')));
},{'/rest/v1/rpc/akili_reserve_withdrawal_once':()=>other}));

test('reader revision checks prevent stale cross-device overwrites and recover a lost success response',async()=>{
 let progress=null;
 const scope=sha('reader:'+uid+':'+bookId);
 const overrides={
  '/rest/v1/akili_entitlements':()=>[{book_id:bookId,user_id:uid,order_id:other}],
  '/rest/v1/ebook_orders':()=>[{id:other,book_id:bookId,user_id:uid,status:'paid'}],
  '/rest/v1/akili_reading_progress':(url,opts)=>{
   if(opts.method==='GET')return progress?[progress]:[];
   const body=JSON.parse(opts.body);
   assert.equal(opts.headers.Prefer.includes('return=representation'),true);
   if(opts.method==='POST'){assert.equal(body.user_id,uid);assert.equal(body.book_id,bookId);assert.match(opts.headers.Prefer,/ignore-duplicates/);if(progress)return [];progress=body;return [progress];}
   assert.equal(url.searchParams.get('user_id'),'eq.'+uid);assert.equal(url.searchParams.get('book_id'),'eq.'+bookId);
   if(url.searchParams.get('updated_at')!=='eq.'+progress.updated_at)return [];
   progress={...progress,...body};return [progress];
  }
 };
 await mock('reader',async()=>{
  const save=async(page,revision,reader_scope=scope)=>(await request('market-progress',{bookId,page,total_pages:20,revision,reader_scope}));
  assert.equal((await save(4,null,'wrong')).status,403);
  assert.equal((await save(4,'bad')).status,400);
  const a=await (await save(4,null)).json();assert.equal(a.saved,true);
  const b=await (await save(15,a.revision)).json();assert.equal(b.saved,true);
  const stale=await (await save(8,a.revision)).json();assert.deepEqual(stale,{saved:false,conflict:true,page:15,revision:b.revision});
  assert.equal(progress.page,15);
  const lost=await (await save(15,a.revision)).json();assert.deepEqual(lost,{saved:true,revision:b.revision});
  const backtrack=await (await save(2,b.revision)).json();assert.equal(backtrack.saved,true);assert.equal(progress.page,2);
 },overrides);
});
