const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const providerStatuses=new Set(['pending','completed','failed','expired','voided']);

// Offline triage only. A candidate is not settlement evidence and a bounded
// snapshot cannot establish that an apparently missing charge never existed.
export function reviewSnippeMissingReference(order,providerRows){
  const id=order?.order_id;
  if(typeof id!=='string'||!uuid.test(id)||order.issue!=='missing_reference'||order.reference_recorded!==false
    ||!['pending','paid'].includes(order.order_status)||!Number.isSafeInteger(order.amount_tzs)||order.amount_tzs<500){
    return {outcome:'invalid_order'};
  }
  if(!Array.isArray(providerRows)||providerRows.length>300)return {outcome:'invalid_snapshot'};
  const matches=providerRows.filter(row=>row?.metadata?.order_id===id);
  if(!matches.length)return {outcome:'unmatched_in_snapshot'};
  if(matches.length!==1)return {outcome:'ambiguous'};
  const [row]=matches;
  if(row.amount?.value!==order.amount_tzs||row.amount?.currency!=='TZS')return {outcome:'amount_or_currency_mismatch'};
  if(typeof row.reference!=='string'||!uuid.test(row.reference)||!providerStatuses.has(row.status)){
    return {outcome:'invalid_provider_record'};
  }
  if(providerRows.some(other=>other!==row&&other?.reference===row.reference))return {outcome:'ambiguous'};
  return {outcome:'candidate_for_review',provider_reference:row.reference,provider_status:row.status};
}
