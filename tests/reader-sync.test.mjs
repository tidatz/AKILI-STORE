import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {readerState} from '../public/reader-state.js';
const source=readFileSync(new URL('../public/reader.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/\nopenBook\(\);\s*$/,'');
function fixture(api){
 const elements=new Map(),mem=new Map(),events={};
 const el=id=>{if(!elements.has(id))elements.set(id,{hidden:true,querySelector:()=>el('conflict-text'),addEventListener(){},replaceChildren(){}});return elements.get(id);};
 const storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
 const state=readerState(storage,'account:test',20);
 const context=runInNewContext(source+'\n;({initialize(){details={reader_scope:"scope"};pdf={numPages:20};savedState=state;shownPage=1;},turn(n){page=n;queueProgress();},syncProgress,get:()=>({pending,conflict,revision}),queueProgress})',{
  URLSearchParams,location:{search:'?book=fixture',hash:''},document:{querySelector:el,addEventListener(){},visibilityState:'visible'},window:{addEventListener:(k,v)=>events[k]=v},clearTimeout(){},setTimeout(){return 1;},api,state,Option:class {},readerState
 });
 context.initialize();return {context,state,el,events};
}
test('reader stores a turn immediately, retries after interruption and does not send unchanged pages',async()=>{
 let offline=true;const calls=[];
 const {context,state,el,events}=fixture(async(action,body)=>{calls.push(body);if(offline)throw Error('offline');return {saved:true,revision:'2026-12-25T12:00:00Z'};});
 context.turn(7);assert.equal(state.read().pending.page,7);
 await context.syncProgress();assert.equal(state.read().pending.page,7);
 offline=false;await events.online(); // event calls syncProgress without returning it
 await new Promise(r=>setImmediate(r));
 assert.equal(state.read().pending,null);assert.match(el('#reader-save-status').textContent,/akaunti/);
 context.turn(7);await context.syncProgress();assert.equal(calls.length,2);
});
test('older in-flight responses do not cause the latest intentional page to be lost',async()=>{
 let finish;const calls=[];
 const {context,state}=fixture(async(action,body)=>{calls.push(body);if(calls.length===1)return new Promise(r=>finish=r);return {saved:true,revision:'2026-12-25T12:00:01Z'};});
 context.turn(8);const first=context.syncProgress();context.turn(5);
 assert.equal(state.read().pending.page,5);finish({saved:true,revision:'2026-12-25T12:00:00Z'});
 await first;await new Promise(r=>setImmediate(r));
 assert.deepEqual(calls.map(c=>c.page),[8,5]);assert.equal(calls[1].revision,'2026-12-25T12:00:00Z');assert.equal(state.read().pending,null);
});
test('reader conflict is explicit and prevents automatic overwrite of another device',async()=>{
 let calls=0;
 const {context,state,el}=fixture(async()=>++calls===1?{saved:false,conflict:true,page:11,revision:'2026-12-25T12:00:00Z'}:{saved:true,revision:'2026-12-25T12:00:01Z'});
 context.turn(4);await context.syncProgress();
 assert.equal(el('#reader-conflict').hidden,false);assert.match(el('conflict-text').textContent,/11/);
 await context.syncProgress();assert.equal(calls,1);assert.equal(state.read().pending.page,4);
 el('#reader-use-local').onclick();await new Promise(r=>setImmediate(r));
 assert.equal(calls,2);assert.equal(state.read().pending,null);
});
