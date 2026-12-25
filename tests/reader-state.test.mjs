import test from 'node:test';
import assert from 'node:assert/strict';
import {readerState} from '../public/reader-state.js';
const memory=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),m};};
test('a pending page and named bookmarks survive a refresh, without storing a receipt or PDF token',()=>{
 const storage=memory(),a=readerState(storage,'account:fictional',20);
 assert.equal(a.write({pending:{page:12,total:20,revision:null},bookmarks:new Map([[4,'Mwanzo'],[12,'Sura ya pili']])}),true);
 const b=readerState(storage,'account:fictional',20).read();
 assert.equal(b.pending.page,12);assert.deepEqual([...b.bookmarks],[[4,'Mwanzo'],[12,'Sura ya pili']]);
 assert.doesNotMatch([...storage.m.values()].join(),/access_token|signedURL|https:/);
});
test('another account, book or guest purchase does not inherit bookmarks or progress',()=>{
 const storage=memory();
 readerState(storage,'account:a-book-a',20).write({page:5,bookmarks:new Map([[5,'私']])});
 for(const id of ['account:b-book-a','account:a-book-b','guest:purchase-a',null]){
  const r=readerState(storage,id,20).read();assert.equal(r.page,null);assert.equal(r.bookmarks.size,0);
 }
});
test('invalid storage, changed document length and blocked device storage fail safely',()=>{
 const storage=memory(),a=readerState(storage,'account:fictional',20);
 a.write({pending:{page:19,total:20,revision:null},bookmarks:new Map([[19,'End']])});
 const b=readerState(storage,'account:fictional',10).read();
 assert.equal(b.pending,null);assert.equal(b.bookmarks.size,0);
 storage.setItem('akili-reader-state-v1:account:fictional','{invalid');
 assert.equal(a.read().pending,null);
 const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
 assert.equal(readerState(blocked,'account:fictional',20).write({page:4}),false);
 assert.equal(readerState(blocked,'account:fictional',20).read().page,null);
});
