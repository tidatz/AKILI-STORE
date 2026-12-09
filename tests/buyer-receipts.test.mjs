import test from 'node:test';
import assert from 'node:assert/strict';
import {sendAuthorSaleSms,sendBuyerReceiptSms} from '../netlify/buyer-receipts.mjs';
const order={id:'11111111-1111-4111-8111-111111111111',book_id:'44444444-4444-4444-8444-444444444444',status:'paid',amount_tzs:15000,customer_phone:'255712345678',verification_test:false};
async function fixture(run,{enabled=true,uncertain=false,authorActive=true}={}){
 const env={SUPABASE_URL:'https://db.test',SUPABASE_SERVICE_ROLE_KEY:'local',EHUB_API_KEY:'test-only',EHUB_API_SECRET:'secret-test',EHUB_SENDER_ID:'22222222-2222-4222-8222-222222222222',EHUB_WEBHOOK_SECRET:'test-only',EHUB_BUYER_RECEIPT_SMS_ENABLED:String(enabled),EHUB_AUTHOR_SALE_SMS_ENABLED:String(enabled)};
 const saved=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]])),fetch=globalThis.fetch;
 const sent=[],deliveries=new Map();const authorId='55555555-5555-4555-8555-555555555555';const response=(v)=>Response.json(v);
 try{
  Object.assign(process.env,env);
  globalThis.fetch=async(input,opts={})=>{
    const u=new URL(input),b=opts.body?JSON.parse(opts.body):null;
    if(u.hostname==='sms.ehub.co.tz'){
      assert.equal(u.pathname,'/api/v1/sms/send');sent.push(b);
      if(uncertain)throw new TypeError('simulated timeout');
      return response({success:true,data:{message_id:'33333333-3333-4333-8333-333333333333'}});
    }
    if(u.pathname.endsWith('/akili_ledger')){
      assert.equal(u.searchParams.get('order_id'),'eq.'+order.id);
      return response([{author_id:authorId}]);
    }
    if(u.pathname.endsWith('/akili_profiles')){
      assert.equal(u.searchParams.get('user_id'),'eq.'+authorId);
      return response([{user_id:authorId,phone:'255754321098',status:authorActive?'active':'restricted'}]);
    }
    if(u.pathname.endsWith('/ebook_books'))return response([{id:order.book_id,title:'Kitabu cha mfano'}]);
    if(u.pathname.endsWith('/akili_message_deliveries')){
      const key=u.searchParams.get('key')?.slice(3)||b.key;
      const delivery=deliveries.get(key);
      if(opts.method==='POST'){if(!delivery)deliveries.set(key,b);return response(null);}
      if(opts.method==='PATCH'){
       if(delivery.status!==u.searchParams.get('status').slice(3))return response([]);
       Object.assign(delivery,b);return response([delivery]);
      }
      return response(delivery?[{...delivery}]:[]);
    }
    if(u.pathname.endsWith('/akili_sms_messages'))return response(null);
    throw Error('Unstubbed '+u.pathname);
  };
  await run({sent,delivery:()=>deliveries.get('buyer-receipt:'+order.id)});
 }finally{globalThis.fetch=fetch;for(const[k,v]of Object.entries(saved)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
}
test('settled orders send one receipt to the buyer, even when confirmation paths race',async()=>fixture(async f=>{
 await Promise.all([sendBuyerReceiptSms(order),sendBuyerReceiptSms(order)]);
 assert.equal(await sendBuyerReceiptSms(order),true);assert.equal(f.sent.length,1);
 assert.equal(f.sent[0].to,order.customer_phone);
 assert.match(f.sent[0].message,/15,000/);assert.doesNotMatch(f.sent[0].message,/\.pdf|token=|PIN/);
 assert.equal(f.delivery().status,'accepted');
}));
test('uncertain send is retained without sending a second receipt',async()=>fixture(async f=>{
 assert.equal(await sendBuyerReceiptSms(order),false);
 assert.equal(await sendBuyerReceiptSms(order),false);
 assert.equal(f.sent.length,1);assert.equal(f.delivery().status,'unknown');
},{uncertain:true}));
test('pending, verification, and disabled delivery never send SMS',async()=>{
 await fixture(async f=>{
  await sendBuyerReceiptSms({...order,status:'pending'});await sendBuyerReceiptSms({...order,verification_test:true});
  assert.equal(f.sent.length,0);assert.equal(f.delivery(),undefined);
 });
 await fixture(async f=>{assert.equal(await sendBuyerReceiptSms(order),false);assert.equal(f.sent.length,0);},{enabled:false});
});


test('paid sale SMS goes to credited author once, separately from the buyer receipt',async()=>fixture(async f=>{
 await Promise.all([sendAuthorSaleSms(order),sendAuthorSaleSms(order),sendBuyerReceiptSms(order)]);
 assert.equal(await sendAuthorSaleSms(order),true);
 assert.equal(f.sent.length,2);
 const author=f.sent.find(m=>m.to==='255754321098');
 assert.match(author.message,/Kitabu cha mfano/);assert.doesNotMatch(author.message,/255712345678/);
 assert.equal(f.sent.filter(m=>m.to===order.customer_phone).length,1);
}));
test('unpaid orders and restricted authors do not receive a sale alert',async()=>{
 await fixture(async f=>{assert.equal(await sendAuthorSaleSms({...order,status:'pending'}),false);assert.equal(f.sent.length,0);});
 await fixture(async f=>{assert.equal(await sendAuthorSaleSms(order),false);assert.equal(f.sent.length,0);},{authorActive:false});
});
