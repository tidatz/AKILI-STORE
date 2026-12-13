import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewSnippeMissingReference as review} from '../scripts/review-snippe-missing-reference.mjs';

const id='af111111-1111-4111-8111-111111111111';
const ref='22222222-2222-4222-8222-222222222222';
const order=Object.freeze({order_id:id,order_status:'pending',issue:'missing_reference',reference_recorded:false,amount_tzs:25000});
const provider=Object.freeze({reference:ref,status:'completed',amount:Object.freeze({value:25000,currency:'TZS'}),
  metadata:Object.freeze({order_id:id}),customer:Object.freeze({email:'fixture@example.invalid'})});

test('no or inexact order UUID in a bounded snapshot stays unmatched, never expired',()=>{
  const nonmatches=[null,{reference:ref},{...provider,metadata:{order_id:id.toUpperCase()}},{...provider,metadata:{order_id:id+' '}}];
  assert.deepEqual(review(order,[]),{outcome:'unmatched_in_snapshot'});
  assert.deepEqual(review(order,nonmatches),{outcome:'unmatched_in_snapshot'});
});
test('one exact UUID and equal amount yields only a candidate reference/status and no customer data',()=>{
  assert.deepEqual(review(order,Object.freeze([provider])),{outcome:'candidate_for_review',provider_reference:ref,provider_status:'completed'});
  for(const status of ['pending','failed','expired','voided']){
    assert.deepEqual(review({...order,order_status:'paid'},[{...provider,status}]),
      {outcome:'candidate_for_review',provider_reference:ref,provider_status:status});
  }
});
test('duplicate UUID matches or a reused provider reference are ambiguous',()=>{
  const second={...provider,reference:'33333333-3333-4333-8333-333333333333',amount:null};
  assert.deepEqual(review(order,[provider,second]),{outcome:'ambiguous'});
  assert.deepEqual(review(order,[provider,provider]),{outcome:'ambiguous'});
  assert.deepEqual(review(order,[provider,{reference:ref}]),{outcome:'ambiguous'});
});
test('mismatches never yield a provider candidate',()=>{
  for(const amount of [{value:500,currency:'TZS'},{value:25000,currency:'USD'},{value:'25000',currency:'TZS'},null]){
    assert.deepEqual(review(order,[{...provider,amount}]),{outcome:'amount_or_currency_mismatch'});
  }
});
test('missing/invalid fields fail closed and snapshot processing is bounded',()=>{
  for(const bad of [{...order,reference_recorded:true},{...order,amount_tzs:499},{...order,order_id:'bad'},null]){
    assert.deepEqual(review(bad,[provider]),{outcome:'invalid_order'});
  }
  assert.deepEqual(review(order,Array(301).fill(null)),{outcome:'invalid_snapshot'});
  assert.deepEqual(review(order,{}),{outcome:'invalid_snapshot'});
  for(const patch of [{reference:''},{status:'paid'},{status:'unknown'}]){
    assert.deepEqual(review(order,[{...provider,...patch}]),{outcome:'invalid_provider_record'});
  }
});
