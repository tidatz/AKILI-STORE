// Candidate for a strictly scoped approved pilot. No real provider is bound here.
import {payoutPlan,compareVerifiedPayout} from './payout-preflight.mjs';
export function createSnippePayoutProvider(snippe,webhookUrl){
 // Reuses the existing server-side, authenticated transport. No env values exposed.
 return {
  balance: ()=>snippe('/payments/balance'),
  quote: amount=>snippe('/payouts/fee?amount='+encodeURIComponent(amount)),
  send: (p,name)=>snippe('/payouts/send',{method:'POST',headers:{'Idempotency-Key':p.key},body:{amount:p.amount,channel:'mobile',recipient_phone:p.recipient,recipient_name:name,narration:'AKILI withdrawal',metadata:{withdrawal_id:p.withdrawalId},...(webhookUrl?{webhook_url:webhookUrl}:{})}}),
  get: reference=>snippe('/payouts/'+encodeURIComponent(reference)),
  list: (limit,offset)=>snippe('/payouts?limit='+encodeURIComponent(limit)+'&offset='+encodeURIComponent(offset))
 };
}
// authorization comes exclusively from a trusted server-side approval and verified
// destination record; never from the browser request body. The caller must bind
// this to one approved reserved withdrawal, fresh authenticated funds and limits.
export async function dispatchApproved({enabled,reservation,authorization,store,provider}){
 if(enabled!==true)return {status:'disabled'};
 if(!reservation||authorization?.approved!==true||authorization.withdrawalId!==reservation.id||authorization.verifiedPhone!==reservation.phone||typeof authorization.verifiedName!=='string'||!authorization.verifiedName.trim()||authorization.verifiedName.length>120)return {status:'not_authorized'};
 const net=reservation.amount_tzs-reservation.fee_tzs;
 if(reservation.status!=='pending'||!Number.isSafeInteger(net)||net<=0)return {status:'not_pending'};
 // Quote is a read-only provider call. No send unless the durable claim commits.
 const plan=payoutPlan(reservation,await provider.quote(net));
 const b=await provider.balance();
 if(b?.available?.currency!=='TZS'||!Number.isSafeInteger(b.available.value)||b.available.value<plan.amount+plan.providerFee)return {status:'insufficient_provider_balance'};
 if(await store.claim(plan,authorization)!==true)return {status:'already_claimed'};
 let ack;
 try{ack=await provider.send(plan,authorization.verifiedName.trim())}catch{
   // The send may have reached the provider. Keep the reservation and do not retry.
   await store.hold(plan.withdrawalId,'uncertain'); return {status:'held'};
 }
 const r=ack?.data??ack;
 if(!r||typeof r.reference!=='string'||!r.reference.length||compareVerifiedPayout(plan,r.reference,r)==='review'){
   await store.hold(plan.withdrawalId,'review');return {status:'held'};
 }
 try{await store.bind(plan.withdrawalId,r.reference)}catch{
   // A second dispatch is still forbidden after claim even if recording acknowledgement fails.
   await store.hold(plan.withdrawalId,'uncertain');return {status:'held'};
 }
 return {status:'submitted',reference:r.reference};
}
// Provider GET, never create/send. Do not trust a caller-supplied completed status.
export async function reconcileApproved({plan,reference,store,provider}){
 if(!reference)return {status:'held'};
 let verified;
 try{verified=await provider.get(reference)}catch{return {status:'held'}};
 const outcome=compareVerifiedPayout(plan,reference,verified);
 if(outcome==='paid'){
   await store.finalize(plan.withdrawalId,reference,plan.amount,plan.recipient,plan.currency);
   return {status:'paid'};
 }
 if(outcome==='review')await store.hold(plan.withdrawalId,'review');
 return {status:'held'};
}

export function createPayoutStore(supa){
 const rpc=(name,body)=>supa('/rest/v1/rpc/'+name,{method:'POST',body});
 return {
  claim:(p,a)=>rpc('akili_claim_payout_once',{p_withdrawal_id:p.withdrawalId,p_key:p.key,p_amount:p.amount,p_phone:p.recipient,p_fee:p.providerFee,p_actor_id:a.approvedBy,p_name:a.verifiedName.trim(),p_cutover:a.cutover}),
  bind:(id,ref)=>rpc('akili_bind_payout_reference',{p_withdrawal_id:id,p_reference:ref}),
  hold:(id,state)=>rpc('akili_hold_payout_attempt',{p_withdrawal_id:id,p_state:state}),
  finalize:(id,ref,amount,phone,currency)=>rpc('akili_finalize_verified_payout',{p_withdrawal_id:id,p_reference:ref,p_amount:amount,p_phone:phone,p_currency:currency}),
  reversal:(id,ref)=>rpc('akili_record_payout_reversal',{p_withdrawal_id:id,p_reference:ref})
 };
}
// For an authenticated, admin-only readiness endpoint, after separate review.
// Read-only. Do not expose provider records, key values, or customer details.
export async function probePayoutReadScope(snippe){
 const result=await snippe('/payouts?limit=1');
 return {payout_read_connected:Array.isArray(result?.items)};
}

// Recover a provider reference only for an existing durable, claimed attempt
// with an unknown acknowledgement. All pagination must be covered within the
// supplied bound; a partial/failed search cannot establish uniqueness or failure.
// This function has no dispatch path. Do not use amount/time/phone as identity.
export async function recoverMissingReference({plan,attempt,store,provider,limit=100,maxPages=20}){
 if(!attempt||!['claimed','uncertain','review'].includes(attempt.state)||attempt.provider_reference||attempt.withdrawal_id!==plan.withdrawalId||attempt.idempotency_key!==plan.key||attempt.amount_tzs!==plan.amount||attempt.recipient_phone!==plan.recipient||!Number.isSafeInteger(limit)||limit<1||limit>100||!Number.isSafeInteger(maxPages)||maxPages<1||maxPages>100)return {status:'held'};
 let match=null,complete=false;
 try{
  for(let page=0;page<maxPages;page++){
   const body=await provider.list(limit,page*limit);const items=(body?.data??body)?.items;
   if(!Array.isArray(items)||items.length>limit)return {status:'held'};
   for(const record of items){
    if(record?.metadata?.withdrawal_id!==plan.withdrawalId)continue;
    if(match)return {status:'held'}; // Even an identical duplicate is ambiguous.
    match=record;
   }
   if(items.length<limit){complete=true;break;}
  }
 }catch{return {status:'held'}}
 if(!complete||!match||typeof match.reference!=='string'||!match.reference.trim()||compareVerifiedPayout(plan,match.reference,match)!=='paid')return {status:'held'};
 let verified;
 try{verified=await provider.get(match.reference)}catch{return {status:'held'}};
 const v=verified?.data??verified;
 if(v?.metadata?.withdrawal_id!==undefined&&v.metadata.withdrawal_id!==plan.withdrawalId)return {status:'held'};
 if(compareVerifiedPayout(plan,match.reference,v)!=='paid')return {status:'held'};
 // Only after an authoritative read with matching reference and terms.
 // If either durable write fails, retain the claim and never send again.
 try{await store.bind(plan.withdrawalId,match.reference);await store.finalize(plan.withdrawalId,match.reference,plan.amount,plan.recipient,plan.currency)}catch{return {status:'held'}};
 return {status:'paid'};
}
