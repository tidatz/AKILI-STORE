import {HttpError,isUuid,rows} from './lib.mjs';

const cutoffMs=15*60*1000;
const pageSize=25;
const orderStates=new Set(['pending','paid','failed','expired']);
const paymentStates=new Set(['pending','completed','failed','expired','voided']);
const expectedOrders={pending:'pending',completed:'paid',failed:'failed',expired:'expired',voided:'failed'};

// Read-only local evidence. A missing reference does not mean the provider
// never received the charge. This queue never contacts the provider.
export async function paymentReconciliationPage(after,now=Date.now()){
  if(after!==undefined&&(typeof after!=='string'||!isUuid(after)))throw new HttpError(400,'Kiashiria cha ukurasa si sahihi.');
  const before=new Date(now-cutoffMs).toISOString();
  const batch=await rows('ebook_orders',
    'select=id,status,created_at,amount_tzs,currency,verification_test,payment:ebook_payments!ebook_payments_order_id_fkey(id,status,provider_reference,amount_tzs,currency)'
     +'&created_at=lte.'+encodeURIComponent(before)+'&verification_test=eq.false&order=id.asc&limit='+pageSize
     +(after?'&id=gt.'+after.toLowerCase():''));
  if(!Array.isArray(batch)||batch.length>pageSize)throw new HttpError(502,'Orodha ya ukaguzi haijathibitishwa.');
  const issues=[];
  let cursor=after?.toLowerCase()||'';
  for(const row of batch){
    const id=typeof row?.id==='string'?row.id.toLowerCase():'';
    if(!isUuid(id)||id<=cursor||row.verification_test!==false||!orderStates.has(row.status)
      ||!Number.isFinite(Date.parse(row.created_at))||Date.parse(row.created_at)>Date.parse(before)
      ||!Number.isSafeInteger(row.amount_tzs)||row.amount_tzs<500||row.currency!=='TZS'||!Object.hasOwn(row,'payment'))
      throw new HttpError(502,'Rekodi ya ukaguzi haijathibitishwa.');
    cursor=id;
    const relation=row.payment;
    // Supabase may serialize the back-reference as one object or an array.
    if(Array.isArray(relation)&&relation.length>1)throw new HttpError(502,'Oda ina zaidi ya muamala mmoja.');
    const payment=Array.isArray(relation)?relation[0]??null:relation;
    if(payment!==null&&(!isUuid(payment?.id)||!paymentStates.has(payment?.status)
      ||typeof payment?.provider_reference!=='string'||!payment.provider_reference.trim()))
      throw new HttpError(502,'Rekodi ya muamala haijathibitishwa.');
    let issue;
    if(!payment){
      if(row.status==='pending'||row.status==='paid')issue='missing_reference';
    }else if(payment.amount_tzs!==row.amount_tzs||payment.currency!==row.currency)issue='amount_mismatch';
    else if(expectedOrders[payment.status]!==row.status)issue='status_mismatch';
    else if(row.status==='pending')issue='pending_provider_check';
    if(issue)issues.push({order_id:id,order_status:row.status,amount_tzs:row.amount_tzs,
      created_at:row.created_at,payment_status:payment?.status??null,reference_recorded:!!payment,issue});
  }
  // Even a short page can be capped by PostgREST. Only an empty page ends traversal.
  return {issues,scanned:batch.length,next_cursor:batch.length?cursor:null,minimum_age_minutes:15};
}
