// Initial release is admin-reviewed author withdrawals only. An unverified
// profile phone is NOT proof of ownership; admin must explicitly verify it.
import {HttpError,clean,isUuid,one,eq,supa,snippe,verifyWebhook} from './lib.mjs';
import {createPayoutStore,createSnippePayoutProvider,dispatchApproved,reconcileApproved,recoverMissingReference,probePayoutReadScope} from './payout-dispatch.mjs';
import {compareVerifiedPayout} from './payout-preflight.mjs';
export const payoutEnabled=()=>process.env.SNIPPE_PAYOUTS_ENABLED==='true';
function callbackUrl(){const site=process.env.SITE_URL;let url;try{url=new URL(site)}catch{throw new HttpError(503,'Payout URL haijasanidiwa.');}if(url.protocol!=='https:'||!['akilistore.com','www.akilistore.com'].includes(url.hostname)||url.username||url.password||url.port)throw new HttpError(503,'Payout URL si rasmi.');return url.origin+'/api?action=payout-webhook';}
function requireID(id){if(!isUuid(id))throw new HttpError(400,'Ombi si sahihi.');return id;}
const attemptFor=id=>one('akili_payout_attempts',eq('withdrawal_id',id));
const planFor=a=>({withdrawalId:a.withdrawal_id,recipient:a.recipient_phone,amount:a.amount_tzs,providerFee:a.quoted_fee_tzs,currency:'TZS',key:a.idempotency_key});
const store=createPayoutStore(supa);
const provider=()=>createSnippePayoutProvider(snippe,callbackUrl());
const normalizePhone=v=>{let s=clean(v,25).replace(/[\s+-]/g,'');if(s.startsWith('0'))s='255'+s.slice(1);return s;};
export async function payoutReadiness(){
 // No payout list details or merchant balance exposed to client.
 if(!process.env.SNIPPE_API_KEY||!process.env.SNIPPE_WEBHOOK_SECRET||!process.env.SITE_URL)throw new HttpError(503,'Configuration ya payout haijakamilika.');
 const checked=await probePayoutReadScope(snippe);if(!checked.payout_read_connected)throw new HttpError(502,'Snippe payout read haijathibitishwa.');
 return {...checked,enabled:payoutEnabled()};
}
export async function adminDispatchPayout(u,b){
 if(!u?.isAdmin)throw new HttpError(403,'Huna ruhusa ya admin.');
 if(!payoutEnabled())throw new HttpError(503,'Payout halisi bado haijawashwa.');
 if(!process.env.SNIPPE_API_KEY||!process.env.SNIPPE_WEBHOOK_SECRET)throw new HttpError(503,'Snippe haijaunganishwa kikamilifu.');
 if(b.confirmed!==true)throw new HttpError(400,'Thibitisha kuwa umehakiki namba na jina la mpokeaji.');
 const id=requireID(b.id),w=await one('akili_withdrawals',eq('id',id));
 if(!w||w.status!=='pending')throw new HttpError(409,'Ombi halipo au tayari limekamilika.');
 // The pilot is bounded to an explicit ceiling; an unset or invalid ceiling fails closed.
 const max=Number(process.env.SNIPPE_PAYOUT_MAX_TZS),cutover=process.env.SNIPPE_PAYOUT_PILOT_START_AT;
 const start=Date.parse(cutover),created=Date.parse(w.created_at);
 if(!cutover||!Number.isFinite(start)||!Number.isFinite(created)||created<start)throw new HttpError(409,'Ombi la kabla ya majaribio lazima lihakikiwe kwa utaratibu wa awali.');
 if(!Number.isSafeInteger(max)||max<10000||w.amount_tzs>max||w.amount_tzs<10000||w.fee_tzs!==2000)throw new HttpError(409,'Kiasi hakiruhusiwi kwenye majaribio ya payout.');
 const name=clean(b.recipient_name,120),phone=normalizePhone(b.confirm_phone),net=w.amount_tzs-w.fee_tzs;
 if(name.length<2||phone!==w.phone||Number(b.confirm_net_tzs)!==net)throw new HttpError(400,'Jina, namba au kiasi kilichothibitishwa hakilingani na ombi.');
 // Only new author requests with operation records; legacy and affiliate stay manual.
 const [request,profile]=await Promise.all([one('akili_withdrawal_request_operations',eq('withdrawal_id',id)+'&'+eq('user_id',w.user_id),'source'),one('akili_profiles',eq('user_id',w.user_id),'role,status,deleted_at')]);
 if(request?.source!=='author'||profile?.role!=='author'||profile.status!=='active'||profile.deleted_at)throw new HttpError(403,'Ombi halistahili payout ya majaribio.');
 // Both the claim RPC and JS authorization guard verify scope and inputs.
 const p=provider();const result=await dispatchApproved({enabled:true,reservation:w,authorization:{approved:true,withdrawalId:id,verifiedPhone:phone,verifiedName:name,approvedBy:u.id,cutover},store,provider:p});
 // All post-claim failures stay reserved. Never send twice.
 return {status:result.status};
}
export async function adminReconcilePayout(u,b){
 if(!u?.isAdmin)throw new HttpError(403,'Huna ruhusa ya admin.');
 if(!process.env.SNIPPE_API_KEY)throw new HttpError(503,'Snippe haijaunganishwa.');
 const id=requireID(b.id),a=await attemptFor(id);if(!a)throw new HttpError(404,'Hakuna payout iliyowahi kuanzishwa kwa ombi hili.');
 if(a.state==='reversed_review')return {status:'review'};
 if(a.state==='verified_paid'){
   const verified=await provider().get(a.provider_reference),p=verified?.data??verified;
   if(p?.status==='reversed'&&p.reference===a.provider_reference&&p.amount?.value===a.amount_tzs&&p.amount?.currency==='TZS'&&p.recipient?.phone===a.recipient_phone){await store.reversal(id,a.provider_reference);return {status:'review'};}
   return {status:compareVerifiedPayout(planFor(a),a.provider_reference,p)==='paid'?'paid':'held'};
 }
 if(a.provider_reference)return reconcileApproved({plan:planFor(a),reference:a.provider_reference,store,provider:provider()});
 return recoverMissingReference({plan:planFor(a),attempt:a,store,provider:provider(),maxPages:2});
}
export async function payoutWebhook(event){
 const payload=verifyWebhook(event);if(!['payout.completed','payout.failed','payout.reversed'].includes(payload?.type))throw new HttpError(400,'Webhook type si payout.');
 const ref=payload.data?.reference;if(typeof ref!=='string'||!ref||ref.length>200)throw new HttpError(400,'Reference si sahihi.');
 // Look up an already-claimed local attempt by known ref or explicit metadata.
 const meta=payload.data?.metadata?.withdrawal_id;let a=await one('akili_payout_attempts',eq('provider_reference',ref));
 if(!a&&isUuid(meta))a=await attemptFor(meta);
 if(!a)throw new HttpError(404,'Payout haijapatikana.');
 if(a.provider_reference&&a.provider_reference!==ref||isUuid(meta)&&meta!==a.withdrawal_id)throw new HttpError(409,'Payout reference mismatch.');
 if(a.state==='reversed_review')return {status:'review'};
 const p=provider(),verified=await p.get(ref),body=verified?.data??verified,plan=planFor(a);
 const metadata=body?.metadata?.withdrawal_id;
 if(metadata!==undefined&&metadata!==a.withdrawal_id)throw new HttpError(409,'Payout metadata mismatch.');
 if(!a.provider_reference){
   // Early callback before send acknowledgement is only bound with exact
   // authoritative metadata and matching immutable amount/phone/reference.
   if(metadata!==a.withdrawal_id||compareVerifiedPayout(plan,ref,body)==='review')throw new HttpError(409,'Payout haijathibitishwa.');
   await store.bind(a.withdrawal_id,ref);
 }
 if(body?.status==='reversed'&&a.state==='verified_paid'&&body.reference===ref&&body.amount?.currency===plan.currency&&body.amount?.value===plan.amount&&body.recipient?.phone===plan.recipient){await store.reversal(a.withdrawal_id,ref);return {status:'review'};}
 const outcome=compareVerifiedPayout(plan,ref,body);
 if(outcome==='paid'){await store.finalize(a.withdrawal_id,ref,plan.amount,plan.recipient,plan.currency);return {status:'paid'};}
 if(outcome==='review'){await store.hold(a.withdrawal_id,'review');return {status:'review'};}
 return {status:'pending'};
}
