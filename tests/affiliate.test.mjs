import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../api/index.js';
import {attachAffiliateOrder} from '../netlify/affiliates.mjs';

const uid='11111111-1111-4111-8111-111111111111';
const affiliateId='22222222-2222-4222-8222-222222222222';
const bookId='33333333-3333-4333-8333-333333333333';
const orderId='44444444-4444-4444-8444-444444444444';
const originalFetch=global.fetch;
const request=(action,body,token='reader-token',query='')=>app.fetch(new Request('https://store.test/api?action='+action+query,{
 method:body?'POST':'GET',
 headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},
 ...(body?{body:JSON.stringify(body)}:{})
}));

async function withMock(callback,overrides={},admin=false){
 const old={SUPABASE_URL:process.env.SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY:process.env.SUPABASE_PUBLISHABLE_KEY,SUPABASE_SERVICE_ROLE_KEY:process.env.SUPABASE_SERVICE_ROLE_KEY};
 Object.assign(process.env,{SUPABASE_URL:'https://database.test',SUPABASE_PUBLISHABLE_KEY:'public-test',SUPABASE_SERVICE_ROLE_KEY:'server-test'});
 const calls=[];
 global.fetch=async(url,opts={})=>{
  url=new URL(url);calls.push({path:url.pathname,query:url.search,opts});
  if(overrides[url.pathname]){const value=await overrides[url.pathname](url,opts);if(value instanceof Response)return value;return new Response(JSON.stringify(value),{status:200,headers:{'Content-Type':'application/json'}});}
  let value=[];
  if(url.pathname==='/auth/v1/user')value={id:uid,email:'qa@example.invalid',email_confirmed_at:new Date().toISOString(),user_metadata:{}};
  else if(url.pathname==='/rest/v1/akili_profiles')value=[{user_id:uid,display_name:'QA Affiliate',email:'qa@example.invalid',role:'reader',status:'active'}];
  else if(url.pathname==='/rest/v1/ebook_admins')value=admin?[{user_id:uid}]:[];
  else if(url.pathname==='/rest/v1/ebook_books')value=[{id:bookId,title:'Book',status:'published'}];
  else if(url.pathname==='/rest/v1/akili_affiliates')value=[{id:affiliateId,user_id:uid,code:'qa-123',status:'active'}];
  else if(url.pathname==='/rest/v1/akili_affiliate_campaigns')value=[];
  else if(url.pathname==='/rest/v1/akili_affiliate_product_rules')value=[];
  else if(url.pathname==='/rest/v1/akili_affiliate_clicks'&&opts.method==='POST')value=[JSON.parse(opts.body)];
  else if(url.pathname==='/rest/v1/akili_order_attributions'&&opts.method==='POST')value=[JSON.parse(opts.body)];
  else if(url.pathname==='/rest/v1/akili_profiles'&&opts.method==='PATCH')value=[];
  return new Response(JSON.stringify(value),{status:200,headers:{'Content-Type':'application/json'}});
 };
 try{await callback(calls);}finally{
  global.fetch=originalFetch;
  for(const[k,v]of Object.entries(old)){if(v===undefined)delete process.env[k];else process.env[k]=v;}
 }
}

test('public affiliate link creates a hashed click token without exposing its stored hash',async()=>withMock(async calls=>{
 const r=await request('affiliate-visit',null,null,'&ref=qa-123&product='+bookId);
 assert.equal(r.status,200);
 const data=await r.json();assert.ok(data.token);assert.equal(data.expires_in_days,30);
 const click=calls.find(c=>c.path==='/rest/v1/akili_affiliate_clicks'&&c.opts.method==='POST');
 assert.ok(click);assert.notEqual(JSON.parse(click.opts.body).token_hash,data.token);
 assert.equal(JSON.parse(click.opts.body).commission_percent_of_platform,10);
}));

test('admin can configure a product rule but each new sale uses the fixed 10% rate',async()=>withMock(async calls=>{
 const r=await request('market-admin-affiliate-product-rule',{product_id:bookId,active:false},'admin-token');
 assert.equal(r.status,200);assert.equal((await r.json()).saved,true);
 const write=calls.find(c=>c.path==='/rest/v1/akili_affiliate_product_rules'&&c.opts.method==='POST');
 assert.equal(JSON.parse(write.opts.body).commission_percent_of_platform,10);
 assert.equal(JSON.parse(write.opts.body).active,false);
}, {}, true));

test('admin endpoints reject conflicting new rates without changing any settings',async()=>withMock(async calls=>{
 for(const [action,body] of [
  ['market-admin-affiliate-product-rule',{product_id:bookId,commission_percent_of_platform:25}],
  ['market-admin-affiliate-campaign',{name:'Test campaign',commission_percent_of_platform:101}],
  ['market-admin-affiliate-campaign-rate',{id:bookId,commission_percent_of_platform:0}]
 ]){
  const r=await request(action,body,'admin-token');
  assert.equal(r.status,400);
 }
 assert.equal(calls.some(c=>['POST','PATCH'].includes(c.opts.method)&&c.path.startsWith('/rest/v1/akili_affiliate_')),false);
}, {}, true));

test('legacy clicks preserve valid attribution but snapshot the fixed 10% for a new order',async()=>withMock(async calls=>{
 const outcome=await attachAffiliateOrder({id:orderId,user_id:null,customer_email:'buyer@example.invalid'},'a'.repeat(64),bookId);
 assert.equal(outcome.attributed,true);
 const write=calls.find(c=>c.path==='/rest/v1/akili_order_attributions'&&c.opts.method==='POST');
 assert.equal(JSON.parse(write.opts.body).commission_percent_of_platform,10);
},{
 '/rest/v1/akili_affiliate_clicks':()=>[{id:orderId,affiliate_id:affiliateId,campaign_id:null,product_id:bookId,commission_percent_of_platform:0,expires_at:'2099-01-01T00:00:00Z'}]
}));

test('self-referral from a historical campaign click is rejected',async()=>withMock(async()=>{
 const token='a'.repeat(64);
 await assert.rejects(()=>attachAffiliateOrder({id:orderId,user_id:uid,customer_email:'qa@example.invalid'},token,bookId),/Self-referral hairuhusiwi/);
},{
 '/rest/v1/akili_affiliate_clicks':()=>[{id:'55555555-5555-4555-8555-555555555555',affiliate_id:affiliateId,campaign_id:null,product_id:bookId,token_hash:'a'.repeat(64),commission_percent_of_platform:30,expires_at:'2099-01-01T00:00:00Z'}],
 '/rest/v1/akili_profiles':()=>[{user_id:uid,email:'qa@example.invalid'}]
}));

test('campaign creation and pause are admin-only, record audit and fix the rate',async()=>{
 const campaignId='55555555-5555-4555-8555-555555555555';
 const values={name:'QA campaign',product_id:bookId,status:'active',starts_at:'2025-01-01',ends_at:'2099-01-01'};
 await withMock(async calls=>{
   assert.equal((await request('market-admin-affiliate-campaign',values)).status,403);
   assert.equal(calls.some(c=>c.opts.method==='POST'&&c.path.includes('campaigns')),false);
 });
 await withMock(async calls=>{
   assert.equal((await request('market-admin-affiliate-campaign',values)).status,200);
   assert.equal((await request('market-admin-affiliate-campaign-status',{id:campaignId,status:'paused'})).status,200);
   const campaignWrites=calls.filter(c=>c.path.endsWith('/akili_affiliate_campaigns')&&['POST','PATCH'].includes(c.opts.method));
   assert.equal(JSON.parse(campaignWrites[0].opts.body).commission_percent_of_platform,10);
   assert.equal(JSON.parse(campaignWrites[1].opts.body).status,'paused');
   assert.equal(calls.filter(c=>c.path.endsWith('/akili_audit_logs')&&c.opts.method==='POST').length,2);
 },{'/rest/v1/akili_affiliate_campaigns':(url,opts)=>[{id:campaignId,...JSON.parse(opts.body||'{}')}]},true);
});

test('affiliate dashboard requests only its own ledger and shows currently available campaigns',async()=>withMock(async calls=>{
 const r=await request('market-affiliate-data');assert.equal(r.status,200);
 const d=await r.json();assert.equal(d.status,'active');assert.equal(d.earned,1000);assert.equal(d.available,800);
 assert.deepEqual(d.campaigns.map(c=>c.code),['valid']);
 assert.equal(d.campaigns[0].commission_percent_of_platform,10);
 assert.ok(calls.some(c=>c.path.endsWith('/akili_ledger')&&new URLSearchParams(c.query).get('affiliate_id')==='eq.'+affiliateId));
 assert.ok(calls.some(c=>c.path.endsWith('/akili_withdrawals')&&new URLSearchParams(c.query).get('user_id')==='eq.'+uid));
 assert.ok(calls.some(c=>c.path.endsWith('/rpc/akili_affiliate_summary')&&JSON.parse(c.opts.body).p_user_id===uid));
},{
 '/rest/v1/akili_affiliate_campaigns':()=>[
  {code:'valid',status:'active',starts_at:'2020-01-01',ends_at:'2099-01-01',product_id:bookId},
  {code:'future',status:'active',starts_at:'2099-01-01'},
  {code:'expired',status:'active',starts_at:'2020-01-01',ends_at:'2021-01-01'},
  {code:'invalid',status:'active',starts_at:'invalid'},
  {code:'archived-product',status:'active',starts_at:'2020-01-01',product_id:orderId}
 ],
 '/rest/v1/rpc/akili_affiliate_summary':()=>[{earned:1000,available:800,clicks:5}]
}));

test('expired, invalid-date and unpublished-product campaigns do not issue attribution tokens',async()=>{
 for(const campaign of [
  {status:'active',starts_at:'invalid'},
  {status:'active',starts_at:'2020-01-01',ends_at:'2021-01-01'},
  {status:'active',starts_at:'2020-01-01',product_id:bookId}
 ])await withMock(async calls=>{
  assert.equal((await request('affiliate-visit',null,null,'&ref=qa-123&campaign=bad')).status,404);
  assert.equal(calls.some(c=>c.path.endsWith('/akili_affiliate_clicks')&&c.opts.method==='POST'),false);
 },{'/rest/v1/akili_affiliate_campaigns':()=>[campaign],'/rest/v1/ebook_books':()=>[{id:bookId,status:'archived'}]});
});
