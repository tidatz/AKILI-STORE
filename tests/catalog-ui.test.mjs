import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/market.js',import.meta.url),'utf8');
const code=source.slice(0,source.lastIndexOf('\n(async()=>{const settings=await authSettings()')).replace(/^import .*;\n/gm,'');
const books=[
 {id:'a',slug:'cafe',title:'Café ya Fundi',author_name:'Amina',category:'Biashara',price_tzs:10000},
 {id:'b',slug:'afya',title:'Afya',author_name:'Dr QA',category:'Afya',price_tzs:5000},
 {id:'c',slug:'zuri',title:'Zuri',author_name:'Amina',category:'Biashara',price_tzs:2000}
];
function fixture(){
 const dom={'#catalog-grid':{},'#result-count':{},'#sort-books':{value:'new'}};
 const views=runInNewContext(code+'\n;({updateCatalog,home,choose:(data,q,category)=>{catalog={books:data};filterSearch=q;filterCategory=category;}})',{
 location:{pathname:'/',hash:'',search:''},document:{addEventListener(){},querySelector:s=>dom[s]||{addEventListener(){}}},window:{addEventListener(){}},sessionStorage:{getItem:()=> '1'},URLSearchParams,icon:()=>'',safeNext:x=>x
 });
 return {dom,views};
}
test('catalog search ignores accents and surrounding whitespace and filters categories independently',()=>{
 const {dom,views}=fixture();
 views.choose(books,'  CAFE  ','Biashara');views.updateCatalog();
 assert.match(dom['#catalog-grid'].innerHTML,/Café ya Fundi/);assert.doesNotMatch(dom['#catalog-grid'].innerHTML,/Afya|Zuri/);
 assert.match(dom['#result-count'].textContent,/^1 /);
 views.choose(books,'Amina','Afya');views.updateCatalog();assert.match(dom['#catalog-grid'].innerHTML,/Hakuna kitabu/);
});
test('catalog sorting by low/high price and title preserves source data',()=>{
 const {dom,views}=fixture();views.choose(books,'','');
 for(const [sort,expected] of [['low',['zuri','afya','cafe']],['high',['cafe','afya','zuri']],['az',['afya','cafe','zuri']]]){
  dom['#sort-books'].value=sort;views.updateCatalog();const html=dom['#catalog-grid'].innerHTML;
  const indices=expected.map(x=>html.indexOf('/book/'+x));assert.ok(indices.every((x,i)=>x>=0&&(i===0||x>indices[i-1])));
 }
 assert.deepEqual(books.map(x=>x.slug),['cafe','afya','zuri']);
});
test('carousel contains all public books and duplicate rail is inaccessible to keyboard; single and empty states work',()=>{
 const {views}=fixture();const html=views.home({books});
 for(const b of books)assert.ok(html.includes('/book/'+b.slug));
 assert.match(html,/aria-hidden="true" inert/);assert.match(html,/tabindex="-1"/);
 assert.doesNotMatch(views.home({books:[books[0]]}),/book-train-track/);
 assert.match(views.home({books:[]}),/Hakuna vitabu/);
 const css=readFileSync(new URL('../public/market.css',import.meta.url),'utf8');
 assert.match(css,/prefers-reduced-motion:reduce[^\n]*book-train-track\{animation:none/);
});
