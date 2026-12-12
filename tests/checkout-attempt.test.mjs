import test from 'node:test';
import assert from 'node:assert/strict';
import {reuseCheckoutAttempt} from '../public/checkout-attempt.js';
test('an old unresolved same-tab checkout is not silently replaced with a new charge key',()=>{
 const saved={fingerprint:'same checkout',checkoutId:'original checkout',createdAt:Date.now()-5*3600000};
 assert.equal(reuseCheckoutAttempt(saved,'same checkout'),saved);
 assert.equal(reuseCheckoutAttempt(saved,'other checkout'),null);
 assert.equal(reuseCheckoutAttempt(null,'same checkout'),null);
});

for(const [name,value] of [['undefined',undefined],['null',null],['empty',''],['whitespace','  '],['number',42],['object',{}],['boolean',false]]){
 test('reject invalid fingerprint: '+name,()=>assert.equal(reuseCheckoutAttempt({fingerprint:value},value),null));
}
test('reject empty saved object',()=>assert.equal(reuseCheckoutAttempt({},'valid'),null));
test('retain exact valid request object',()=>{const saved=Object.freeze({fingerprint:'valid',checkoutId:'original',clientSecret:'synthetic'});assert.equal(reuseCheckoutAttempt(saved,'valid'),saved)});
