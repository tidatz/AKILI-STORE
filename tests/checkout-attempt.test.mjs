import test from 'node:test';
import assert from 'node:assert/strict';
import {reuseCheckoutAttempt} from '../public/checkout-attempt.js';
test('an old unresolved same-tab checkout is not silently replaced with a new charge key',()=>{
 const saved={fingerprint:'same checkout',checkoutId:'original checkout',createdAt:Date.now()-5*3600000};
 assert.equal(reuseCheckoutAttempt(saved,'same checkout'),saved);
 assert.equal(reuseCheckoutAttempt(saved,'other checkout'),null);
 assert.equal(reuseCheckoutAttempt(null,'same checkout'),null);
});
