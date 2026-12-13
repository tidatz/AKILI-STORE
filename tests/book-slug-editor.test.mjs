import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {uploadMime} from '../public/uploads.js';

const source=readFileSync(new URL('../public/market.js',import.meta.url),'utf8');
const editorScript=source.slice(0,source.lastIndexOf('\n(async()=>{const settings=await authSettings()'))
 .replace(/^import .*;\n/gm,'');

function editor({title='',slug='',id='',admin=false}={}){
 const calls=[],listeners={},statuses=new Map();
 const fields={title:{name:'title',value:title},slug:{name:'slug',value:slug,dataset:{}},price_tzs:{value:'500',checkValidity:()=>true}};
 const form={id:'book-form',dataset:id?{id}:{},isConnected:true,elements:{namedItem:k=>fields[k]},
  querySelector:k=>k.startsWith('#file-')||k.startsWith('[data-action="retry-upload"]')?statuses.get(k)||statuses.set(k,{}).get(k):null,querySelectorAll:()=>[]};
 fields.title.form=form;fields.slug.form=form;
 const path=admin?'/admin/books/':'/author/books/';
 const testAPI=runInNewContext(editorScript+'\n;({waitForUpload:()=>uploadQueue,bookPath})',{
  document:{addEventListener:(k,fn)=>listeners[k]=fn,querySelector:()=>({addEventListener(){}}),querySelectorAll:()=>[]},
  window:{addEventListener(){}},location:{pathname:path},history:{replaceState:(_a,_b,href)=>calls.push(['navigate',href])},
  sessionStorage:{getItem:()=>"1"},setTimeout(){},clearTimeout(){},uploadMime,uploadBinary:async()=>{},
  FormData:class{constructor(f){return Object.entries(fields).map(([k,x])=>[k,x.value]);}},
  api:async(action,payload)=>{calls.push([action,payload]);switch(action){
   case 'market-save-book':return {book:{id:'qa-draft'}};
   case 'market-upload':return {url:'https://storage.test/signed',path:'qa-draft/file.pdf'};
   case 'market-complete-upload':return {book:{}};
   default:throw Error('Unexpected action '+action);
  }}
 });
 const upload=async()=>{listeners.change({target:{files:[new Blob(['%PDF-1.7\n'],{type:'application/pdf'})],dataset:{upload:'pdf'},closest:k=>k==='form'?form:null}});await testAPI.waitForUpload();assert.match(statuses.get('#file-state-pdf').textContent,/limepakiwa na kuhifadhiwa/);};
 return {fields,calls,input:k=>listeners.input({target:fields[k]}),upload,bookPath:testAPI.bookPath};
}

test('file selection with an untouched blank slug saves the same URL handle as title input',async()=>{
 for(const [title,expected,admin] of [['Usimamizi wa 2026','usimamizi-wa-2026',false],['Café ya Fundi','cafe-ya-fundi',true],['a'.repeat(99)+' 2026','a'.repeat(99),false]]){
  const typed=editor({title,admin});typed.input('title');assert.equal(typed.fields.slug.value,expected);
  const blank=editor({title,admin});await blank.upload();
  assert.equal(blank.calls[0][1].slug,expected);
  assert.equal(blank.bookPath({slug:blank.calls[0][1].slug}),'/book/'+expected);
  assert.equal(blank.calls[1][1],(admin?'/admin/books/':'/author/books/')+'qa-draft/edit');
  assert.equal(blank.calls[2][1].bookId,'qa-draft');
 }
});

test('a typed custom URL and a saved historic URL survive changing a title and selecting a file',async()=>{
 const custom=editor({title:'Café 2026',slug:'neno-langu-2'});custom.input('slug');custom.input('title');await custom.upload();
 assert.equal(custom.calls[0][1].slug,'neno-langu-2');
 const old=editor({title:'Jina jipya kabisa',slug:'kiungo-cha-zamani',id:'old-book'});old.input('title');await old.upload();
 assert.equal(old.fields.slug.value,'kiungo-cha-zamani');
 assert.equal(old.calls[0][0],'market-upload');assert.equal(old.calls[0][1].bookId,'old-book');
});
