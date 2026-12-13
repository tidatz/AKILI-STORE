import {eq,isUuid,one,patch,supa} from './lib.mjs';
import {ehub,phoneNumber} from './communications.mjs';
import {smsConfig,smsReady} from './sms-config.mjs';

// Only trusted settlement call sites pass a fresh order retrieved from the database.
export async function sendBuyerReceiptSms(order){
 if(process.env.EHUB_BUYER_RECEIPT_SMS_ENABLED!=='true'||order?.status!=='paid'||order.verification_test||
    !isUuid(order.id)||!Number.isSafeInteger(order.amount_tzs)||order.amount_tzs<=0)return false;
 let recipient;
 try{recipient=phoneNumber(order.customer_phone);}catch{return false;}
 return reserveAndSend('buyer-receipt:'+order.id,recipient,
   'AKILI STORE: Tumepokea TSh '+order.amount_tzs.toLocaleString('en-US')+'. Rejea: '+order.id.slice(0,12)+'. Fungua ukurasa wa malipo au kagua barua pepe yako.');
}

export async function sendAuthorSaleSms(order){
 if(process.env.EHUB_AUTHOR_SALE_SMS_ENABLED!=='true'||order?.status!=='paid'||order.verification_test||!isUuid(order.id)||!isUuid(order.book_id))return false;
 try{
  // Use the author credited by settlement, not the current mutable owner of the book.
  const credit=await one('akili_ledger',eq('order_id',order.id)+'&account=eq.author','author_id');
  if(!isUuid(credit?.author_id))return false;
  const [author,book]=await Promise.all([
   one('akili_profiles',eq('user_id',credit.author_id),'user_id,phone,status,deleted_at'),
   one('ebook_books',eq('id',order.book_id),'id,title'),
  ]);
  if(author?.user_id!==credit.author_id||author.status!=='active'||author.deleted_at||book?.id!==order.book_id)return false;
  const recipient=phoneNumber(author.phone);
  const title=String(book.title||'').replace(/\s+/g,' ').trim().slice(0,45);
  return reserveAndSend('author-sale-sms:'+order.id,recipient,
    'AKILI STORE: Kitabu chako "'+title+'" kimenunuliwa. Angalia Shughuli za vitabu kwenye dashibodi yako.');
 }catch{return false;}
}

async function reserveAndSend(key,recipient,message){
 try{
  const config=await smsConfig();if(!smsReady(config))return false;
  await supa('/rest/v1/akili_message_deliveries',{method:'POST',body:{key,recipient,status:'queued'},headers:{Prefer:'resolution=ignore-duplicates'}});
  const current=await one('akili_message_deliveries',eq('key',key));
  if(current?.recipient!==recipient)return false;
  if(current.status==='accepted')return true;
  if(current.status!=='queued')return false;
  const reserved=await patch('akili_message_deliveries',eq('key',key)+'&status=eq.queued',{status:'sending'});
  if(!reserved.length)return false;
  try{
   const result=await ehub('/sms/send',{method:'POST',body:{to:recipient,sender_id:config.senderId,
     message}},config);
   if(!isUuid(result?.message_id))throw Error('Unconfirmed SMS response');
   await supa('/rest/v1/akili_sms_messages',{method:'POST',body:{provider_message_id:result.message_id,phone:recipient,status:'sent'},headers:{Prefer:'resolution=ignore-duplicates'}});
   await patch('akili_message_deliveries',eq('key',key)+'&status=eq.sending',{status:'accepted',provider_message_id:result.message_id});
   return true;
  }catch{
   // Never automatically retry after a dispatch with an uncertain outcome.
   await patch('akili_message_deliveries',eq('key',key)+'&status=eq.sending',{status:'unknown'});
  }
 }catch{/* A notification outage must not reverse settlement or block reading. */}
 return false;
}
