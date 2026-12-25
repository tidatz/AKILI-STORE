import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/market.js',import.meta.url),'utf8');
const code=source.slice(0,source.lastIndexOf('\n(async()=>{const settings=await authSettings()')).replace(/^import .*;\n/gm,'');
const views=runInNewContext(code+'\n;({adminQueue,authorQueue})',{
 location:{pathname:'/admin',hash:'',search:''},document:{addEventListener(){},querySelector:()=>({addEventListener(){}})},window:{addEventListener(){}},sessionStorage:{getItem:()=> '1'},URLSearchParams,icon:()=>'',safeNext:x=>x
});
test('admin operation queue excludes verification-only purchases and visibly distinguishes blocked payout',()=>{
 const html=views.adminQueue({orders:[{status:'pending'},{status:'pending',verification_test:true},{status:'paid',email_sent_at:null},{status:'paid',email_sent_at:'2026-12-25'},{status:'paid',email_sent_at:null,verification_test:true}],books:[],withdrawals:[{status:'pending'}],reviews:[{status:'pending'}],tickets:[{status:'open'}],integration:{payouts_enabled:false}});
 assert.match(html,/Malipo yanayosubiri.*?<b class="">1<\/b>/s);
 assert.match(html,/Email ya access haijathibitishwa.*?<b class="">1<\/b>/s);
 assert.match(html,/Imezimwa · 1/);assert.match(html,/href="\/admin\/support"/);
 assert.match(html,/si jumla ya historia yote/);
});
test('author queue uses only actionable book and withdrawal states',()=>{
 const html=views.authorQueue({books:[{status:'draft'},{status:'published'},{status:'changes_requested'}],withdrawals:[{status:'paid'}]});
 assert.match(html,/Kamilisha rasimu/);assert.match(html,/Marekebisho ya kitabu/);
 assert.doesNotMatch(html,/Maombi ya kutoa mapato|Vitabu vinavyosubiri/);
 const empty=views.authorQueue({books:[{status:'published'}]});assert.match(empty,/Hakuna hatua inayosubiri/);
});
