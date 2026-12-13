import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import app from '../api/index.js';

const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
const c='33333333-3333-4333-8333-333333333333',d='44444444-4444-4444-8444-444444444444';
const profile=(id,name,rest={})=>({user_id:id,display_name:name,status:'active',role:'author',bio:'Mwandishi wa vitabu',email:'private@example.invalid',phone:'PRIVATE',...rest});
const profiles=[profile(a,'Dr Swabur'),profile(b,'Dr Swabur'),profile(c,'Coach'),profile(d,'Caféine')];
const book=(slug,id,credit,rest={})=>({id:slug,slug,title:slug,author_id:id,author_name:credit,status:'published',pdf_path:'private/full.pdf',preview_path:'private/preview.pdf',price_tzs:12000,...rest});
const books=[book('kitabu-cha-kwanza',a,'Dr Swabur'),book('kitabu-cha-pili',b,'Dr Swabur'),book('kitabu-cha-kocha',c,'Daniel Billula Mussa'),book('kitabu-cha-cafe',d,'Caféine'),book('rasimu',c,'Daniel Billula Mussa',{status:'draft'}),book('kilichoondolewa',c,'Daniel Billula Mussa',{status:'archived'})];
const url='https://store.test/api?';
const author=id=>'author-page&authorId='+id;
const canonical=id=>'/authors/id/'+id;
const get=q=>app.fetch(new Request(url+q));
const post=(q,body)=>app.fetch(new Request(url+q,{method:'POST',body:JSON.stringify(body)}));
async function fixture(run, options={}){
 const oldFetch=global.fetch;
 const keys={SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'fixture-key',SITE_URL:'https://store.test'};
 const old=Object.fromEntries(Object.keys(keys).map(k=>[k,process.env[k]]));Object.assign(process.env,keys);
 const calls=[];
 global.fetch=async address=>{
   const u=new URL(address),p=u.searchParams;
   const table=u.pathname.split('/').pop();
   calls.push({table,q:Object.fromEntries(p)});
   if(options.fail===table)throw new Error('synthetic database unavailable');
   let values=table==='akili_profiles'?(options.profiles||profiles):table==='ebook_books'?(options.books||books):table==='ebook_admins'?(options.admins||[]):[];
   for(const field of ['user_id','role','author_id','status','slug']){
     const condition=p.get(field);
     if(condition?.startsWith('eq.'))values=values.filter(x=>x[field]===condition.slice(3));
     if(condition==='not.is.null')values=values.filter(x=>x[field]!=null);
   }
   const start=Number(p.get('offset')||0),limit=Math.min(Number(p.get('limit')||1000),options.rowCap||Infinity);
   values=values.slice(start,start+limit);
   return new Response(JSON.stringify(values),{headers:{'Content-Type':'application/json'}});
 };
 try{await run(calls);}finally{global.fetch=oldFetch;for(const [k,v] of Object.entries(old))if(v===undefined)delete process.env[k];else process.env[k]=v;}
}
test('the catalog gives every published book the stable path of its author without private paths or identity metadata',()=>fixture(async()=>{
 const {books:data}=await (await get('action=catalog')).json();
 assert.equal(data.length,4);
 for(const bookData of data){
   assert.equal(bookData.author_path,canonical(books.find(x=>x.slug===bookData.slug).author_id));
   for(const key of ['pdf_path','preview_path','author_id','email','phone'])assert.equal(bookData[key],undefined);
 }
 const one=await (await post('action=public-book',{slug:'kitabu-cha-kocha'})).json();
 assert.equal(one.book.author_path,canonical(c));
}));

test('same display name resolves independently by ID and lists only that author’s published books',()=>fixture(async calls=>{
 for(const [id,slug] of [[a,'kitabu-cha-kwanza'],[b,'kitabu-cha-pili'],[c,'kitabu-cha-kocha']]){
   const r=await post('action=public-author',{authorId:id});
   assert.equal(r.status,200);
   const data=await r.json();
   assert.equal(data.canonical_path,canonical(id));assert.deepEqual(data.books.map(x=>x.slug),[slug]);
   assert.deepEqual(Object.keys(data.author).sort(),['bio','display_name']);
 }
 assert.equal(calls.filter(x=>x.table==='ebook_books').every(x=>x.q.status==='eq.published'&&x.q.author_id.startsWith('eq.')),true);
}));

test('historical links resolve by unambiguous book credit or accents and never pick an ambiguous namesake',()=>fixture(async()=>{
 for(const [slug,id] of [['daniel-billula-mussa',c],['cafeine',d],['ae-ine',d]]){
   const r=await get('action=author-page&slug='+slug);
   assert.equal(r.status,302);assert.equal(r.headers.get('Location'),canonical(id));
   const legacyApi=await get('action=public-author&slug='+slug);assert.equal(legacyApi.status,200);
   assert.equal((await legacyApi.json()).canonical_path,canonical(id));
 }
 const ambiguous=await get('action=author-page&slug=dr-swabur');
 assert.equal(ambiguous.status,409);assert.equal(ambiguous.headers.get('Location'),null);
 assert.equal(ambiguous.headers.get('X-Robots-Tag'),'noindex');
}));

test('missing, malformed, restricted, deleted and nonauthor profiles are not public; valid empty authors have an empty state',async()=>{
 for(const other of [profile(d,'Reader',{role:'reader'}),profile(d,'Restricted',{status:'restricted'}),profile(d,'Deleted',{deleted_at:'2026-01-01'})]){
   await fixture(async()=>{
     const r=await get('action='+author(d));
     assert.equal(r.status,404);assert.equal(r.headers.get('X-Robots-Tag'),'noindex');
     assert.ok(!(await r.text()).includes(other.display_name));
   },{profiles:[other]});
 }
 await fixture(async()=>{
   const r=await get('action='+author(a));assert.equal(r.status,200);assert.match(await r.text(),/Bado hakuna vitabu/);
   assert.equal((await post('action=public-author',{authorId:[a],slug:'dr-swabur'})).status,404);
   assert.equal((await get('action=author-page&authorId=bogus&slug=coach')).status,404);
 },{books:[]});
});

test('admin-authored publication can show the public profile, but an admin without published books is not exposed',async()=>{
 const setup={profiles:[profile(c,'Coach',{role:'reader'})],admins:[{user_id:c}]};
 await fixture(async()=>assert.equal((await get('action='+author(c))).status,200),setup);
 await fixture(async()=>assert.equal((await get('action='+author(c))).status,404),{...setup,books:[]});
});

test('author HTTP HTML and direct book pages have crawlable canonical routes with safe public markup',()=>fixture(async()=>{
 const authorPage=await get('action='+author(c));assert.equal(authorPage.status,200);
 const raw=await authorPage.text();
 assert.match(raw,new RegExp('<link rel="canonical" href="https://store.test'+canonical(c)+'"'));
 assert.match(raw,/<h1>Coach<\/h1>/);assert.match(raw,/kitabu-cha-kocha/);assert.doesNotMatch(raw,/rasimu|kilichoondolewa|private\/full|PRIVATE|private@example|fixture-key/);
 assert.match(raw,/"@type":"ProfilePage"/);
 const bookPage=await get('action=book-page&slug=kitabu-cha-kocha');
 assert.match(await bookPage.text(),new RegExp('href="'+canonical(c)+'">Daniel Billula Mussa'));
 const catalogPage=await get('action=store-page&page=books');
 assert.match(await catalogPage.text(),new RegExp('href="'+canonical(c)+'">Daniel Billula Mussa'));
}));

test('legacy detection scans beyond the first page and declines to guess across the safety cap',async()=>{
 const many=Array.from({length:250},(_,n)=>profile('abcdefab-0000-4000-8000-'+String(n).padStart(12,'0'),'Other '+n));
 await fixture(async()=>{
   const r=await get('action=author-page&slug=dr-swabur');
   assert.equal(r.status,409);
 },{profiles:[profile(a,'Dr Swabur'),...many,profile(b,'Dr Swabur')],books:[]});
 const tooMany=Array.from({length:2001},(_,n)=>profile('abcdefab-0000-4000-8000-'+String(n).padStart(12,'0'),'Other '+n));
 await fixture(async()=>assert.equal((await get('action=author-page&slug=coach')).status,503),{profiles:tooMany,books:[]});
});
test('legacy namesakes behind a smaller server row cap are rejected while canonical authors stay scoped',async()=>{
 const ids=Array.from({length:101},(_,n)=>'00000000-0000-4000-8000-'+String(n+1).padStart(12,'0'));
 const cappedProfiles=ids.map((id,n)=>profile(id,n===0||n===100?'Same Name':'Other '+n));
 const cappedBooks=[book('first-book',ids[0],'First credit'),book('last-book',ids[100],'Last credit')];
 await fixture(async calls=>{
   const legacy=await get('action=author-page&slug=same-name');
   assert.equal(legacy.status,409);assert.equal(legacy.headers.get('Location'),null);
   assert.equal((await post('action=public-author',{slug:'same-name'})).status,409);
   assert.ok(calls.some(x=>x.table==='akili_profiles'&&x.q.offset==='100'));
   for(const [id,slug] of [[ids[0],'first-book'],[ids[100],'last-book']]){
     const response=await post('action=public-author',{authorId:id});
     assert.equal(response.status,200);
     const data=await response.json();
     assert.equal(data.canonical_path,canonical(id));
     assert.deepEqual(data.books.map(x=>x.slug),[slug]);
   }
 },{rowCap:100,profiles:cappedProfiles,books:cappedBooks});
});
test('legacy book credits behind a smaller server row cap cannot select the wrong author',async()=>{
 const cappedBooks=Array.from({length:101},(_,n)=>book('book-'+String(n).padStart(3,'0'),n===100?b:a,n===0||n===100?'Shared Credit':'Other '+n));
 await fixture(async calls=>{
   const response=await get('action=author-page&slug=shared-credit');
   assert.equal(response.status,409);assert.equal(response.headers.get('Location'),null);
   assert.ok(calls.some(x=>x.table==='ebook_books'&&x.q.offset==='100'&&x.q.author_id==='not.is.null'));
 },{rowCap:100,profiles:[profile(a,'First author'),profile(b,'Last author')],books:cappedBooks});
});
test('capped legacy scans accept the exact row limit only after an empty probe and reject overflow',async()=>{
 const limited=Array.from({length:2000},(_,n)=>profile('00000000-0000-4000-8000-'+String(n+1).padStart(12,'0'),n===0?'Only author':'Other '+n));
 await fixture(async()=>{
   const response=await get('action=author-page&slug=only-author');
   assert.equal(response.status,503);assert.equal(response.headers.get('Location'),null);
 },{rowCap:100,profiles:[...limited,profile(b,'Only author')],books:[]});
 await fixture(async calls=>{
   const response=await get('action=author-page&slug=only-author');
   assert.equal(response.status,302);assert.equal(response.headers.get('Location'),canonical(limited[0].user_id));
   assert.ok(calls.some(x=>x.table==='akili_profiles'&&x.q.offset==='2000'&&x.q.limit==='1'));
 },{rowCap:100,profiles:limited,books:[]});
});
test('tiny server pages exhaust a bounded legacy scan without resolving a partial match',async()=>{
 const limited=Array.from({length:65},(_,n)=>profile('00000000-0000-4000-8000-'+String(n+1).padStart(12,'0'),n===0?'Only author':'Other '+n));
 await fixture(async calls=>{
   const response=await get('action=author-page&slug=only-author');
   assert.equal(response.status,503);assert.equal(response.headers.get('Location'),null);
   const pages=calls.filter(x=>x.table==='akili_profiles');
   assert.ok(pages.length<=64,'public legacy lookups must cap database requests');
   assert.ok(pages.every(x=>x.q.offset!==undefined));
 },{rowCap:1,profiles:limited,books:[]});
});
test('author route signals transient storage backend failure without asking bots to index a failure page',()=>fixture(async()=>{
 const r=await get('action='+author(c));assert.equal(r.status,503);
 assert.match(await r.text(),/name="robots" content="noindex"/);
},{fail:'akili_profiles'}));
test('Vercel routes serve ID and old paths server side while leaving private author dashboard routes alone',async()=>{
 const json=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'));
 assert.equal(json.rewrites.find(x=>x.source==='/authors/id/:id').destination,'/api?action=author-page&authorId=:id');
 assert.equal(json.rewrites.find(x=>x.source==='/authors/:slug').destination,'/api?action=author-page&slug=:slug');
 assert.equal(json.rewrites.find(x=>x.source==='/author/:path*').destination,'/app-shell.html');
});

test('a direct shared book leads to its own author and checkout, including for an accented legacy slug',()=>fixture(async calls=>{
 const vercel=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'));
 function readPublic(path){
   // Resolve the selected public rewrites using the checked-in config,
   // then call the real adapter. No browser or hosted Vercel is claimed.
   const patterns=[['/book/:slug',/^\/book\/([^/]+)$/,'slug'],
     ['/authors/id/:id',/^\/authors\/id\/([^/]+)$/,'id'],['/authors/:slug',/^\/authors\/([^/]+)$/,'slug']];
   for(const [source,parse,key] of patterns){
     const match=parse.exec(path);if(!match)continue;
     const route=vercel.rewrites.find(x=>x.source===source);
     assert.ok(route,source);
     const target=route.destination.replace(':'+key,encodeURIComponent(decodeURIComponent(match[1])));
     return app.fetch(new Request(new URL(target,'https://store.test')));
   }
   throw Error('Unexpected fixture path '+path);
 }
 const path='/book/kitabu-cha-cafe';
 const response=await readPublic(path);assert.equal(response.status,200);
 const html=await response.text();
 assert.match(html,/<main[^>]*class="book-focus"/);
 assert.doesNotMatch(html,/<a[^>]+href="(?:\/|\/books|\/categories)"/);
 assert.ok(html.includes('<link rel="canonical" href="https://store.test'+path+'">'));
 assert.ok(html.includes('<meta property="og:url" content="https://store.test'+path+'">'));
 assert.match(html,/<meta property="og:image" content="https:\/\/db\.test\/storage\/v1\/object\/public\/ebook-assets\/cafe\.webp">/);
 const href=html.match(/<a href="(\/authors\/id\/[^"]+)">Caféine<\/a>/)?.[1];
 assert.equal(href,canonical(d));
 assert.match(html,/<a class="btn primary" href="\/checkout\/kitabu-cha-cafe">Nunua kitabu<\/a>/);
 assert.ok(vercel.rewrites.some(r=>r.source.startsWith('/checkout/')&&r.destination==='/app-shell.html'));
 for(const old of ['/authors/'+encodeURIComponent('caféine'),'/authors/ae-ine']){
   const redirect=await readPublic(old);assert.equal(redirect.status,302);assert.equal(redirect.headers.get('Location'),href);
 }
 const page=await readPublic(href);assert.equal(page.status,200);
 const title=await page.text();assert.match(title,/<h1>Caféine<\/h1>/);
 assert.deepEqual([...new Set([...title.matchAll(/href="(\/book\/[^"]+)"/g)].map(x=>x[1]))],[path]);
 assert.ok(calls.every(item=>['ebook_books','akili_profiles','ebook_admins'].includes(item.table)));
},{books:books.map(b=>b.author_id===d?{...b,cover_path:'cafe.webp'}:b)}));
