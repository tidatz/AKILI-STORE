import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../public/market.js',import.meta.url),'utf8');
const editor=source.slice(0,source.lastIndexOf('\n(async()=>{const settings=await authSettings()')).replace(/^import .*;\n/gm,'');
const book={id:'qa-book',title:'Kitabu cha jaribio',author_name:'Mwandishi QA'};
const order={id:'qa-order-001',email:'reader@example.invalid',status:'paid',amount_tzs:1000};
const token='a'.repeat(64);
const render=(receipt,{listeners={},shareBook=()=>{}}={})=>runInNewContext(editor+'\n;({purchaseView,libraryCards,policies})',{
 location:{pathname:'/purchase/qa-order-001',hash:'',search:''},
 document:{addEventListener:(type,handler)=>{listeners[type]=handler;},querySelector:()=>({addEventListener(){}})},window:{addEventListener(){}},
 sessionStorage:{getItem:key=>key==='akili-intro'?'1':key==='akili-receipt'&&receipt?JSON.stringify(receipt):null},
 URLSearchParams, shareBook, icon:()=>'',safeNext:x=>x
});
const noDownload=markup=>assert.doesNotMatch(markup,/Pakua PDF|data-action="download-(?:receipt|book)"|fungua au pakua/i);

test('a paid guest receipt links to protected reading and explains account recovery',()=>{
 const html=render({orderId:order.id,token}).purchaseView({order:{...order,account_bound:false},book});
 assert.match(html,new RegExp('href="/reader.html\\?token='+token+'"[^>]*>Soma kitabu'));
 assert.match(html,/Hifadhi kwenye maktaba yako/);
 assert.match(html,/href="\/register\?next=%2Fmy-library"/);
 assert.match(html,/Baada ya kuithibitisha/);
 noDownload(html);
});

test('an account receipt and library card link to reading but offer no denied action',()=>{
 const views=render();
 const html=views.purchaseView({order:{...order,account_bound:true},book});
 assert.match(html,/href="\/reader\.html\?book=qa-book"[^>]*>Soma kitabu/);
 assert.match(html,/href="\/my-library"/);
 noDownload(html);
 const library=views.libraryCards([book]);
 assert.match(library,/href="\/reader\.html\?book=qa-book"[^>]*>Anza kusoma/);
 noDownload(library);
});

test('a guest receipt without a local reader key directs to email and account recovery, not a broken reader link',()=>{
 const html=render().purchaseView({order:{...order,account_bound:false},book});
 assert.doesNotMatch(html,/href="\/reader\.html/);
 assert.match(html,/kiungo cha kusoma kwenye email/i);
 assert.match(html,/href="\/login\?next=%2Fmy-library"/);
});

test('purchase policies describe in-store reading rather than promising a download',()=>{
 const html=render().policies();
 assert.match(html,/soma kitabu chako ndani ya AKILI STORE/i);
 noDownload(html);
});

test('archived and unknown share eligibility stay hidden for paid guest, account and library views',()=>{
 const views=render({orderId:order.id,token});
 for(const can_share of [false,undefined]){
  const archived={...book,slug:'kitabu-cha-jaribio',can_share};
  for(const account_bound of [false,true]){
   const receipt=views.purchaseView({order:{...order,account_bound},book:archived});
   assert.doesNotMatch(receipt,/data-action="share-book"/);
   assert.match(receipt,/Soma kitabu/);
  }
  const library=views.libraryCards([archived]);
  assert.doesNotMatch(library,/data-action="share-book"/);
  assert.match(library,/Anza kusoma/);
 }
});
test('a reopened paid guest receipt shares its specific published book without a loaded catalogue',async()=>{
 const listeners={},attempts=[];
 const views=render({orderId:order.id,token},{listeners,shareBook:async b=>{attempts.push({...b});return {shared:true};}});
 const published={...book,slug:'kitabu-cha-jaribio',can_share:true};
 const sharePattern=/data-action="share-book" data-share-slug="([^"]+)" data-share-title="([^"]+)"/;
 for(const account_bound of [false,true])assert.match(views.purchaseView({order:{...order,account_bound},book:published}),sharePattern);
 assert.match(views.libraryCards([published]),sharePattern);
 const guest=views.purchaseView({order:{...order,account_bound:false},book:published});
 const [,shareSlug,shareTitle]=guest.match(sharePattern);
 await listeners.click({preventDefault(){},target:{closest:()=>({dataset:{action:'share-book',shareSlug,shareTitle}})}});
 assert.deepEqual(attempts,[{slug:published.slug,title:published.title}]);
});
