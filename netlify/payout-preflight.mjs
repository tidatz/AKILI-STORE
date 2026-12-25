// Candidate only. No provider requests, persistence, or route activation.
import {createHash} from 'node:crypto';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const phone=/^255\d{9}$/;
const integer=n=>typeof n==='number'&&Number.isSafeInteger(n);
const pos=n=>integer(n)&&n>0;
export function payoutPlan(reservation, quote){
 if(!reservation||reservation.status!=='pending'||!uuid.test(reservation.id)||!phone.test(reservation.phone)||!pos(reservation.amount_tzs)||!integer(reservation.fee_tzs)||reservation.fee_tzs<0||reservation.fee_tzs>=reservation.amount_tzs)throw Error('Invalid pending reservation');
 const amount=reservation.amount_tzs-reservation.fee_tzs;
 const q=quote?.data??quote;
 if(!q||q.currency!=='TZS'||q.amount!==amount||!integer(q.fee_amount)||q.fee_amount<0||q.total_amount!==amount+q.fee_amount)throw Error('Invalid provider fee quote');
 if(q.fee_amount>reservation.fee_tzs)throw Error('Provider fee exceeds reserved fee');
 return Object.freeze({withdrawalId:reservation.id,recipient:reservation.phone,amount,currency:'TZS',providerFee:q.fee_amount,key:createHash('sha256').update('akili-withdrawal:'+reservation.id).digest('hex').slice(0,30)});
}
export function compareVerifiedPayout(plan, reference, response){
 const p=response?.data??response;
 if(!p||!reference||p.reference!==reference||p.amount?.currency!==plan.currency||p.amount?.value!==plan.amount||p.recipient?.phone!==plan.recipient)return 'review';
 if(p.status==='completed')return 'paid';
 if(p.status==='pending')return 'hold';
 // Never release a financial reservation on a timeout, unknown status,
 // or a reversal after settlement. Require authoritative reconciliation.
 if(p.status==='failed'||p.status==='reversed')return 'review';
 return 'hold';
}
