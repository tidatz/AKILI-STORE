import test from 'node:test';
import assert from 'node:assert/strict';
import {salesPeriod,inSalesPeriod} from '../netlify/sales-period.mjs';
test('Tanzania sales calendar filter includes midnight local and excludes next day',()=>{
 const p=salesPeriod({from:'2026-12-15',to:'2026-12-15'});
 assert.equal(new Date(p.start).toISOString(),'2026-12-14T21:00:00.000Z');
 assert.equal(new Date(p.end).toISOString(),'2026-12-15T21:00:00.000Z');
 assert.equal(inSalesPeriod({paid_at:'2026-12-14T20:59:59Z'},p),false);
 assert.equal(inSalesPeriod({paid_at:'2026-12-14T21:00:00Z'},p),true);
 assert.equal(inSalesPeriod({paid_at:'2026-12-15T20:59:59Z'},p),true);
 assert.equal(inSalesPeriod({paid_at:'2026-12-15T21:00:00Z'},p),false);
 assert.equal(inSalesPeriod({},p),false);
 assert.equal(inSalesPeriod({},salesPeriod()),true);
});
test('invalid and reversed dates fail closed',()=>{
 for(const q of [{from:'2026-02-31'},{to:'2026-12-1'},{from:'2026-12-17',to:'2026-12-15'},{from:'2026-12-15&status=eq.pending'}])assert.throws(()=>salesPeriod(q),e=>e.status===400);
});
