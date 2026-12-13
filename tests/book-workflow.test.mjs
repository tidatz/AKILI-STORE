import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PDFDocument} from 'pdf-lib';
import sharp from 'sharp';
import app from '../api/index.js';
import {sha} from '../netlify/lib.mjs';
const owner='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',id='33333333-3333-4333-8333-333333333333';
const full=await PDFDocument.create();for(let i=0;i<7;i++)full.addPage();const pdf=await full.save();
const png=await sharp({create:{width:12,height:18,channels:3,background:'#1d4ed8'}}).png().toBuffer();
const baseBook={id,author_id:owner,author_name:'QA',title:'Maarifa',slug:'maarifa',category:'Biashara',price_tzs:500,cover_path:id+'/cover.png',pdf_path:id+'/full.pdf',preview_path:null,status:'draft'};
const orderId='44444444-4444-4444-8444-444444444444',guestOrderId='55555555-5555-4555-8555-555555555555';
const guestSecret='b'.repeat(64);
const req=(action,values,{authenticated=true}={})=>app.fetch(new Request('https://store.test/api?action='+action,{method:'POST',headers:{...(authenticated?{Authorization:'Bearer qa'}:{}),'Content-Type':'application/json'},body:JSON.stringify(values)}));
async function fixture(fn,{admin=false,role='author',author=owner,book=baseBook,paid=false,paidBookId=id,guestExpires=null,checkout=false}={}){
 const oldFetch=global.fetch,env={SUPABASE_URL:'https://database.test',SUPABASE_PUBLISHABLE_KEY:'public',SUPABASE_SERVICE_ROLE_KEY:'private',RESEND_API_KEY:'',EMAIL_FROM:'',SITE_URL:'https://store.test',SNIPPE_API_KEY:'mock-only',SNIPPE_WEBHOOK_SECRET:'mock-only',SNIPPE_PAYMENTS_ENABLED:String(checkout)},prev=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 let current={...book,author_id:author};const objects=new Map([['ebook-pdfs/'+id+'/full.pdf',pdf],['ebook-previews/'+id+'/sample.pdf',pdf],['ebook-assets/'+id+'/cover.png',png]]),patches=[],audit=[],notifications=[],writes=[],signed=[],versions=[],external=[],deletes=[];
 global.fetch=async(input,opts={})=>{
  const u=new URL(input),path=u.pathname,body=opts.body&&typeof opts.body==='string'?JSON.parse(opts.body):opts.body;
  if(u.hostname!=='database.test'){external.push(u.hostname);throw Error('External requests are disabled in this fixture');}
  if(opts.method==='DELETE'){deletes.push(path);throw Error('Archive must not delete data');}
  if(path==='/auth/v1/user')return Response.json({id:owner,email:'qa@example.invalid',email_confirmed_at:'2026-01-01'});
  if(path==='/rest/v1/akili_profiles')return Response.json([{user_id:owner,email:'qa@example.invalid',display_name:'QA',role,status:'active'}]);
  if(path==='/rest/v1/ebook_admins')return Response.json(admin?[{user_id:owner}]:[]);
  if(path==='/rest/v1/ebook_books'){
   if(opts.method==='PATCH'){patches.push(body);current={...current,...body};return Response.json([current]);}
   if(opts.method==='POST'){current={...body};return Response.json([current]);}
   if(u.searchParams.get('status')==='eq.published'&&current.status!=='published')return Response.json([]);
   if(u.searchParams.has('slug'))return Response.json(u.searchParams.get('slug')==='eq.'+current.slug?[current]:[]);
   return Response.json([current]);
  }
  if(path==='/rest/v1/akili_audit_logs'){audit.push(body);return Response.json([body]);}
  if(path==='/rest/v1/akili_notifications'){notifications.push(body);return Response.json([body]);}
  if(path==='/rest/v1/akili_product_versions'){versions.push(body);return Response.json([body]);}
  if(path==='/rest/v1/akili_author_links'||path==='/rest/v1/akili_book_grants'||path==='/rest/v1/akili_reading_progress')return Response.json([]);
  if(path==='/rest/v1/akili_entitlements')return Response.json(paid?[{order_id:orderId,book_id:id,user_id:owner}]:[]);
  if(path==='/rest/v1/ebook_access_tokens')return Response.json(guestExpires?[{id:'fixture-access',order_id:guestOrderId,expires_at:guestExpires,revoked_at:null}]:[]);
  if(path==='/rest/v1/ebook_orders'){
   if(guestExpires&&u.searchParams.get('id')==='eq.'+guestOrderId)return Response.json([{id:guestOrderId,user_id:null,book_id:id,status:'paid',checkout_secret_hash:sha(guestSecret)}]);
   return Response.json(paid?[{id:orderId,user_id:owner,book_id:paidBookId,status:'paid'}]:[]);
  }
  if(path==='/rest/v1/ebook_access_events')return Response.json([body]);
  if(path.startsWith('/storage/v1/object/upload/sign/')){signed.push({path,body});return Response.json({url:path.replace('/storage/v1/object/upload/sign/','/object/upload/sign/')+'?token=upload'});}
  if(opts.method==='POST'&&path.startsWith('/storage/v1/object/sign/')){signed.push({path,body});return Response.json({signedURL:path.replace('/storage/v1','')});}
  if(path.startsWith('/storage/v1/object/sign/')){const bytes=objects.get(path.slice('/storage/v1/object/sign/'.length));return bytes?new Response(bytes):new Response('',{status:404});}
  if(opts.method==='POST'&&(path.startsWith('/storage/v1/object/ebook-previews/')||path.startsWith('/storage/v1/object/ebook-reader-cache/'))){const key=path.slice('/storage/v1/object/'.length);objects.set(key,body);writes.push(key);return Response.json({Key:key});}
  throw Error('Unexpected URL '+path);
 };
 try{await fn({objects,patches,audit,notifications,writes,signed,versions,external,deletes,current:()=>current});}finally{global.fetch=oldFetch;for(const[k,v]of Object.entries(prev)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
}
test('attaching a full PDF saves only file fields, measures pages and creates a private sample',async()=>fixture(async d=>{
 const r=await req('market-complete-upload',{bookId:id,kind:'pdf',path:id+'/full.pdf',title:'Do not overwrite'});assert.equal(r.status,200,await r.clone().text());const result=await r.json();assert.equal(result.book.page_count,7);assert.equal(result.book.title,'Maarifa');assert.equal(result.book.status,'draft');assert.equal(d.patches[0].title,undefined);assert.equal(d.patches[0].pdf_path,id+'/full.pdf');assert.equal((await PDFDocument.load(d.objects.get('ebook-previews/'+result.book.preview_path))).getPageCount(),2);
}));
test('a cover upload attaches without requiring a full PDF or a separate form save',async()=>fixture(async d=>{
 const r=await req('market-complete-upload',{bookId:id,kind:'cover',path:id+'/cover.png'});assert.equal(r.status,200,await r.clone().text());assert.equal(d.patches.length,1);assert.equal(d.patches[0].cover_path,id+'/cover.png');assert.equal(d.writes.length,0);
},{book:{...baseBook,pdf_path:null}}));
test('manual full-book samples are automatically shortened before attachment',async()=>fixture(async d=>{
 const r=await req('market-complete-upload',{bookId:id,kind:'preview',path:id+'/sample.pdf'});assert.equal(r.status,200,await r.clone().text());const result=await r.json();assert.equal(result.preview_generated,true);assert.notEqual(result.book.preview_path,id+'/sample.pdf');assert.equal(d.current().status,'draft');
}));
test('upload completion rejects another book path and another author before any file write',async()=>{
 await fixture(async d=>{assert.equal((await req('market-complete-upload',{bookId:id,kind:'pdf',path:other+'/full.pdf'})).status,403);assert.equal(d.patches.length,0);});
 await fixture(async d=>{assert.equal((await req('market-complete-upload',{bookId:id,kind:'pdf',path:id+'/full.pdf'})).status,403);assert.equal(d.patches.length,0);},{author:other});
});
const published={...baseBook,status:'published'};
const pdfUpload={bookId:id,kind:'pdf',mime:'application/pdf',size:pdf.length};
test('readers and non-owning authors cannot sign, attach or inspect published book files',async()=>{
 for(const options of [{role:'reader'},{author:other}])await fixture(async d=>{
  assert.equal((await req('market-upload',pdfUpload)).status,403);
  assert.equal((await req('market-complete-upload',{bookId:id,kind:'pdf',path:published.pdf_path})).status,403);
  assert.equal((await req('market-inspect-file',{bookId:id,kind:'pdf'})).status,403);
  assert.deepEqual([d.signed.length,d.patches.length,d.versions.length,d.writes.length],[0,0,0,0]);
 },{book:published,...options});
});
test('owning author replaces a validated PDF in a published book without deleting the previous object',async()=>fixture(async d=>{
 const r=await req('market-upload',pdfUpload);assert.equal(r.status,200,await r.clone().text());
 const {url,path}=await r.json();assert.ok(path.startsWith(id+'/'));assert.notEqual(path,published.pdf_path);
 assert.equal(new URL(url).pathname,'/storage/v1/object/upload/sign/ebook-pdfs/'+path);
 d.objects.set('ebook-pdfs/'+path,pdf);
 const complete=await req('market-complete-upload',{bookId:id,kind:'pdf',path});assert.equal(complete.status,200,await complete.clone().text());
 assert.equal(d.current().status,'published');assert.equal(d.current().pdf_path,path);
 assert.equal(d.current().title,published.title);assert.equal(d.current().price_tzs,published.price_tzs);
 assert.equal(d.versions.length,1);assert.equal(d.versions[0].snapshot.pdf_path,published.pdf_path);
 assert.ok(d.objects.has('ebook-pdfs/'+published.pdf_path));
 assert.equal((await PDFDocument.load(d.objects.get('ebook-previews/'+d.current().preview_path))).getPageCount(),2);
},{book:published}));
test('invalid PDF replacement leaves published file and version unchanged',async()=>fixture(async d=>{
 const r=await req('market-upload',pdfUpload);assert.equal(r.status,200,await r.clone().text());
 const {path}=await r.json();d.objects.set('ebook-pdfs/'+path,Buffer.from('not a PDF'));
 assert.equal((await req('market-complete-upload',{bookId:id,kind:'pdf',path})).status,400);
 assert.equal(d.current().pdf_path,published.pdf_path);
 assert.deepEqual([d.patches.length,d.versions.length,d.writes.length],[0,0,0]);
},{book:published}));
test('guest gets only the signed sample while an entitled reader gets a protected copy after archive',async()=>{
 await fixture(async d=>{
  const r=await req('preview',{bookId:id},{authenticated:false});assert.equal(r.status,200,await r.clone().text());
  assert.match((await r.json()).url,/\/object\/sign\/ebook-previews\//);
  assert.equal(d.signed.length,1);assert.equal(d.signed[0].body.expiresIn,300);
  assert.equal((await req('market-access',{bookId:id,purpose:'read'},{authenticated:false})).status,401);
  assert.equal(d.signed.length,1);
 },{book:{...published,preview_path:id+'/public-sample.pdf'}});
 await fixture(async d=>{
  const r=await req('market-access',{bookId:id,purpose:'read'});assert.equal(r.status,200,await r.clone().text());
  const data=await r.json();assert.equal(data.protected,true);assert.match(data.url,/\/object\/sign\/ebook-reader-cache\//);
  const protectedPdf=await PDFDocument.load(d.objects.get(d.writes[0]));
  assert.equal(protectedPdf.getPageCount(),7);assert.match(protectedPdf.getTitle(),/Protected Reader Copy/);
  assert.equal((await req('preview',{bookId:id},{authenticated:false})).status,404);
  assert.equal((await req('market-access',{bookId:id,purpose:'download'})).status,403);
 },{role:'reader',book:{...published,status:'archived'},paid:true});
});
test('paid entitlement must match the same book as the supporting order',async()=>fixture(async d=>{
 const r=await req('market-access',{bookId:id,purpose:'read'});
 assert.equal(r.status,403);assert.equal(d.signed.length,0);assert.equal(d.writes.length,0);
},{role:'reader',book:published,paid:true,paidBookId:other}));
test('the signed upload is book-scoped and permits retrying the same unique object',async()=>fixture(async()=>{
 const r=await req('market-upload',{bookId:id,kind:'pdf',mime:'application/pdf',size:pdf.length});assert.equal(r.status,200,await r.clone().text());const v=await r.json();assert.ok(v.path.startsWith(id+'/'));assert.ok(v.url.startsWith('https://database.test/storage/v1/object/upload/sign/ebook-pdfs/'+id+'/'));
}));
test('one moderation request saves editor changes and publishes after verifying files',async()=>fixture(async d=>{
 const r=await req('market-admin-moderate',{id,status:'published',changes:{title:'Jina lililoboreshwa',description:'Maelezo halisi',page_count:99}});assert.equal(r.status,200,await r.clone().text());assert.equal(d.patches.length,1);assert.equal(d.current().status,'published');assert.equal(d.current().page_count,7);assert.equal(d.current().title,'Jina lililoboreshwa');assert.ok(d.current().preview_path);assert.equal(d.notifications.length,1);
},{admin:true}));
test('repeating an already published moderation request is a no-op',async()=>fixture(async d=>{
 assert.equal((await req('market-admin-moderate',{id,status:'published'})).status,200);assert.equal(d.patches.length,0);assert.equal(d.notifications.length,0);assert.equal(d.writes.length,0);
},{admin:true,book:{...baseBook,status:'published'}}));
test('authors cannot use admin moderation and incomplete books are not published',async()=>{
 await fixture(async d=>{assert.equal((await req('market-admin-moderate',{id,status:'published'})).status,403);assert.equal(d.patches.length,0);});
 await fixture(async d=>{assert.equal((await req('market-admin-moderate',{id,status:'published'})).status,400);assert.equal(d.patches.length,0);},{admin:true,book:{...baseBook,pdf_path:null}});
});

test('an invited author publishes directly without an admin approval state',async()=>fixture(async d=>{
 const r=await req('market-submit-book',{id});assert.equal(r.status,200,await r.clone().text());assert.equal((await r.json()).published,true);assert.equal(d.current().status,'published');assert.equal(d.patches.length,1);assert.ok(d.current().preview_path);assert.ok(d.audit.some(a=>a.details?.self_published===true));
}));
test('previously submitted books can also publish without waiting for an admin',async()=>fixture(async d=>{
 const r=await req('market-submit-book',{id});assert.equal(r.status,200);assert.equal(d.current().status,'published');
},{book:{...baseBook,status:'submitted'}}));
test('incomplete author books stay unpublished and repeated publish clicks are idempotent',async()=>{
 await fixture(async d=>{assert.equal((await req('market-submit-book',{id})).status,400);assert.equal(d.patches.length,0);},{book:{...baseBook,cover_path:null}});
 await fixture(async d=>{assert.equal((await req('market-submit-book',{id})).status,200);assert.equal(d.patches.length,0);},{book:{...baseBook,status:'published'}});
});


test('new draft save without a slug preserves accents and digits in the public URL handle',async()=>fixture(async d=>{
 const r=await req('market-save-book',{title:'Café ya Fundi 2026',price_tzs:500});
 assert.equal(r.status,200,await r.clone().text());assert.equal((await r.json()).book.slug,'cafe-ya-fundi-2026');
 assert.equal(d.current().status,'draft');
}));

test('renaming a published book without a slug preserves its existing public route',async()=>fixture(async d=>{
 const r=await req('market-save-book',{id,title:'Jina jipya 2026',price_tzs:500});
 assert.equal(r.status,200,await r.clone().text());assert.equal((await r.json()).book.slug,published.slug);
 const direct='/book/'+published.slug;
 const {rewrites}=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'));
 const rewrite=rewrites.find(x=>x.source==='/book/:slug');
 const page=await app.fetch(new Request('https://store.test'+rewrite.destination.replace(':slug',direct.split('/').at(-1))));
 assert.equal(page.status,200);assert.match(await page.text(),/Jina jipya 2026/);
},{book:published}));


test('an explicit valid custom slug is still accepted on draft save',async()=>fixture(async d=>{
 const r=await req('market-save-book',{id,title:'Jina jipya 2026',price_tzs:500,slug:'chaguo-2026'});
 assert.equal(r.status,200,await r.clone().text());assert.equal(d.current().slug,'chaguo-2026');
}));


test('first full-PDF attachment generates two protected sample pages without a manual preview',async()=>fixture(async d=>{
 const r=await req('market-upload',pdfUpload);assert.equal(r.status,200,await r.clone().text());
 const {path}=await r.json();d.objects.set('ebook-pdfs/'+path,pdf);
 const completed=await req('market-complete-upload',{bookId:id,kind:'pdf',path});
 assert.equal(completed.status,200,await completed.clone().text());
 const {book,preview_generated}=await completed.json();assert.equal(preview_generated,true);
 assert.equal(book.status,'draft');assert.equal(book.page_count,7);
 assert.equal((await PDFDocument.load(d.objects.get('ebook-previews/'+book.preview_path))).getPageCount(),2);
 assert.deepEqual(d.external,[]);
},{book:{...baseBook,pdf_path:null,preview_path:null}}));

test('admin archive stops new public purchases but preserves paid account and guest protected access',async()=>fixture(async d=>{
 const readBook=async r=>{assert.equal(r.status,200,await r.clone().text());return (await r.json()).book;};
 const accountReceipt=()=>req('receipt',{orderId});
 const guestReceipt=()=>req('receipt',{orderId:guestOrderId,clientSecret:guestSecret},{authenticated:false});
 const library=()=>app.fetch(new Request('https://store.test/api?action=market-library',{headers:{Authorization:'Bearer qa'}}));
 const publishedDto=await readBook(await req('public-book',{slug:published.slug},{authenticated:false}));
 assert.equal(publishedDto.can_share,true);
 for(const getReceipt of [accountReceipt,guestReceipt])assert.equal((await readBook(await getReceipt())).can_share,true);
 const archived=await req('market-admin-moderate',{id,status:'archived'});assert.equal(archived.status,200,await archived.clone().text());
 assert.equal(d.current().status,'archived');assert.equal(d.versions[0].snapshot.status,'published');
 assert.equal((await req('public-book',{slug:published.slug},{authenticated:false})).status,404);
 for(const getReceipt of [accountReceipt,guestReceipt]){
  const book=await readBook(await getReceipt());
  assert.equal(book.can_share,false);assert.equal(book.id,id);assert.equal(book.pdf_path,undefined);
 }
 const libraryResult=await library();assert.equal(libraryResult.status,200,await libraryResult.clone().text());
 const [owned]= (await libraryResult.json()).books;
 assert.equal(owned.id,id);assert.equal(owned.can_share,false);assert.equal(owned.pdf_path,undefined);
 const fresh=await req('checkout',{bookId:id,checkoutId:'66666666-6666-4666-8666-666666666666',name:'Reader QA',email:'another@example.invalid',phone:'255700000000',clientSecret:'c'.repeat(64)},{authenticated:false});
 assert.equal(fresh.status,409,await fresh.clone().text());assert.match((await fresh.json()).error,/tayari kwa mauzo/);
 const account=await req('market-access',{bookId:id,purpose:'read'});assert.equal(account.status,200,await account.clone().text());assert.equal((await account.json()).protected,true);
 const guest=await req('access',{token:'a'.repeat(64),purpose:'read'},{authenticated:false});
 assert.equal(guest.status,200,await guest.clone().text());assert.equal((await guest.json()).protected,true);
 assert.equal((await req('access',{token:'a'.repeat(64),purpose:'download'},{authenticated:false})).status,403);
 assert.ok(d.objects.has('ebook-pdfs/'+published.pdf_path));assert.deepEqual(d.deletes,[]);assert.deepEqual(d.external,[]);
},{book:published,admin:true,paid:true,guestExpires:new Date(Date.now()+3600000).toISOString(),checkout:true}));

test('an expired guest reading link signs no file and sends no notification',async()=>fixture(async d=>{
 const r=await req('access',{token:'a'.repeat(64),purpose:'read'},{authenticated:false});
 assert.equal(r.status,403);assert.deepEqual([d.signed,d.writes,d.external,d.notifications],[[],[],[],[]]);
},{book:{...published,status:'archived'},guestExpires:new Date(Date.now()-3600000).toISOString()}));

test('published cover replacement keeps the PDF, price, route and prior snapshot',async()=>fixture(async d=>{
 const r=await req('market-upload',{bookId:id,kind:'cover',mime:'image/png',size:png.length});assert.equal(r.status,200);
 const {path}=await r.json();d.objects.set('ebook-assets/'+path,png);
 const complete=await req('market-complete-upload',{bookId:id,kind:'cover',path});assert.equal(complete.status,200,await complete.clone().text());
 assert.equal(d.current().cover_path,path);assert.equal(d.current().pdf_path,published.pdf_path);
 assert.equal(d.current().price_tzs,published.price_tzs);assert.equal(d.current().slug,published.slug);assert.equal(d.current().status,'published');
 assert.equal(d.versions[0].snapshot.cover_path,published.cover_path);
},{book:published}));

test('published price and description updates preserve public slug and version snapshot',async()=>fixture(async d=>{
 const r=await req('market-save-book',{id,title:published.title,price_tzs:7500,description:'Maelezo mapya'});
 assert.equal(r.status,200,await r.clone().text());assert.equal(d.current().price_tzs,7500);assert.equal(d.current().description,'Maelezo mapya');
 assert.equal(d.current().slug,published.slug);assert.equal(d.current().status,'published');assert.equal(d.versions[0].snapshot.price_tzs,published.price_tzs);
},{book:published}));
