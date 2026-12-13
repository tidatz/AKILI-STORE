import {HttpError,clean,isUuid,supa} from './lib.mjs';

export async function reserveWithdrawal(userId, input, source, minimum=1){
 const amount=Number(input.amount_tzs),operationId=input.operationId;
 let phone=clean(input.phone,25).replace(/[^0-9]/g,'');
 if(phone.startsWith('0'))phone='255'+phone.slice(1);
 if(!Number.isSafeInteger(amount)||amount<1||amount>2147483647||!/^255\d{9}$/.test(phone))
   throw new HttpError(400,'Jaza kiasi na namba sahihi.');
 if(amount<minimum)throw new HttpError(400,'Kiwango cha chini cha kutoa ni TSh 10,000.');
 if(typeof operationId!=='string'||!isUuid(operationId))throw new HttpError(400,'Fungua fomu mpya ya kutoa pesa.');
 const id=await supa('/rest/v1/rpc/akili_reserve_withdrawal_once',{method:'POST',body:{
  p_user_id:userId,p_operation_id:operationId,p_amount:amount,p_phone:phone,p_source:source
 }});
 if(typeof id!=='string'||!isUuid(id))throw new HttpError(502,'Ombi halijathibitishwa. Jaribu tena kwenye fomu hii bila kubadili taarifa.');
 return {requested:true,id};
}
