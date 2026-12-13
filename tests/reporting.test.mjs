import test from 'node:test';
import assert from 'node:assert/strict';
import {walletStatement} from '../public/reporting.js';
import {readFileSync} from 'node:fs';
test('wallet statement includes signed transactions, gross withdrawal and fee without private phone or note',()=>{
 const csv=walletStatement({transactions:[{id:'id1',account:'author',amount_tzs:10000,created_at:'2026-01-01'},{id:'id2',account:'author_reversal',amount_tzs:-500}],withdrawals:[{id:'id3',amount_tzs:10000,fee_tzs:2000,status:'paid',phone:'secret',note:'private'}]});
 assert.match(csv,/"author_reversal","id2","-500"/);assert.match(csv,/"withdrawal","id3","10000","2000","paid"/);assert.doesNotMatch(csv,/secret|private/);
});
test('CSV quotes commas and neutralizes formula injection',()=>{
 const csv=walletStatement({transactions:[{id:'=CMD()',account:'a,"b"',created_at:'  +evil',amount_tzs:2}]});
 assert.match(csv,/"'=CMD\(\)"/);assert.match(csv,/"a,""b"""/);assert.match(csv,/"'  \+evil"/);
});
test('sales view removes stale customer contact and pending counters; wallet statement has wired action',()=>{
 const src=readFileSync(new URL('../public/market.js',import.meta.url),'utf8');
 assert.match(src,/market-author-sales-summary/);assert.match(src,/a==='wallet-statement'/);assert.match(src,/Historia ya miamala/);
 assert.doesNotMatch(src,/d\.customerOrders\.filter\(x=>x\.status==='pending'\)/);
});
