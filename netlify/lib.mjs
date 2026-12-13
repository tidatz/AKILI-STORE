import crypto from 'node:crypto';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const sha = value => crypto.createHash('sha256').update(value).digest('hex');
export const randomToken = () => crypto.randomBytes(32).toString('hex');
export const isUuid = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s || '');
export const clean = (v, max=200) => String(v ?? '').trim().slice(0,max);
const base = () => {
  const url = process.env.SUPABASE_URL?.replace(/\/$/,'');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new HttpError(503,'Database configuration haijakamilika.');
  return {url,key};
};
export async function supa(path, {method='GET',body,headers={}}={}) {
  const {url,key}=base();
  const response=await fetch(url+path,{
    method,
    headers:{apikey:key,Authorization:'Bearer '+key,Accept:'application/json',
      ...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},
    ...(body!==undefined?{body:JSON.stringify(body)}:{})
  });
  const raw=await response.text();
  let result; try {result=raw?JSON.parse(raw):null;} catch {result=raw;}
  if(!response.ok) { console.error('Supabase API error',response.status,String(result?.message||result).slice(0,180));
    throw new HttpError(502,'Tatizo la kuhifadhi au kusoma taarifa.'); }
  return result;
}
export async function rows(table, query='') {return await supa('/rest/v1/'+table+'?'+query);}
export async function insert(table, values) {return await supa('/rest/v1/'+table,{method:'POST',body:values,headers:{Prefer:'return=representation'}});}
export async function patch(table, query, values) {return await supa('/rest/v1/'+table+'?'+query,{method:'PATCH',body:values,headers:{Prefer:'return=representation'}});}
export async function remove(table, query) {return await supa('/rest/v1/'+table+'?'+query,{method:'DELETE',headers:{Prefer:'return=representation'}});}
export const eq = (key,value) => key+'=eq.'+encodeURIComponent(String(value));
export async function one(table,filter,select='*') {
  const result=await rows(table, 'select='+encodeURIComponent(select)+'&'+filter+'&limit=1');
  return result?.[0]||null;
}
export function assetUrl(path) {
  if(!path) return null;
  const {url}=base();
  return url+'/storage/v1/object/public/ebook-assets/'+path.split('/').map(encodeURIComponent).join('/');
}
export async function signFile(bucket,path,expiresIn=900) {
  const result=await supa('/storage/v1/object/sign/'+bucket+'/'+path.split('/').map(encodeURIComponent).join('/'),
    {method:'POST',body:{expiresIn}});
  if(!result?.signedURL) throw new HttpError(502,'PDF haipatikani kwa sasa.');
  return new URL('/storage/v1'+result.signedURL,base().url).href;
}
export async function adminUser(event) {
  const token=(event.headers.authorization||event.headers.Authorization||'').replace(/^Bearer\s+/i,'');
  if(!token) throw new HttpError(401,'Ingia kama Admin.');
  const {url,key}=base();
  const response=await fetch(url+'/auth/v1/user',{headers:{apikey:process.env.SUPABASE_PUBLISHABLE_KEY||key,Authorization:'Bearer '+token}});
  if(!response.ok) throw new HttpError(401,'Session imeisha. Ingia tena.');
  const user=await response.json();
  if(!isUuid(user.id) || !await one('ebook_admins',eq('user_id',user.id))) throw new HttpError(403,'Huna ruhusa ya Admin.');
  const profile=await one('akili_profiles',eq('user_id',user.id));
  if(!user.email_confirmed_at||!profile||profile.status!=='active'||profile.deleted_at)throw new HttpError(403,'Akaunti hii haiwezi kufanya usimamizi.');
  return user;
}
export async function snippe(path,options={}) {
  const key=process.env.SNIPPE_API_KEY;
  if(!key) throw new HttpError(503,'Snippe haijaunganishwa.');
  const response=await fetch('https://api.snippe.sh/v1'+path,{
    signal:AbortSignal.timeout(12000),
    method:options.method||'GET',
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json',...(options.headers||{})},
    ...(options.body?{body:JSON.stringify(options.body)}:{})
  });
  const json=await response.json().catch(()=>null);
  if(!response.ok||json?.status==='error') {
    console.error('Snippe API failure',response.status,json?.error_code||'unknown');
    throw new HttpError(502,'Malipo hayakuanzishwa au kuthibitishwa. Jaribu tena.');
  }
  return json?.data;
}
export function verifyWebhook(event) {
  const secret=process.env.SNIPPE_WEBHOOK_SECRET;
  if(!secret) throw new HttpError(503,'Webhook signing secret haijawekwa.');
  const h=Object.fromEntries(Object.entries(event.headers).map(([k,v])=>[k.toLowerCase(),v]));
  const timestamp=String(h['x-webhook-timestamp']||'');
  const signature=String(h['x-webhook-signature']||'');
  if(!/^\d+$/.test(timestamp)||!/^[0-9a-f]{64}$/i.test(signature)) throw new HttpError(401,'Invalid webhook headers');
  if(Math.abs(Math.floor(Date.now()/1000)-Number(timestamp))>300) throw new HttpError(401,'Stale webhook');
  const raw=event.isBase64Encoded?Buffer.from(event.body||'','base64').toString('utf8'):(event.body||'');
  const expected=crypto.createHmac('sha256',secret).update(timestamp+'.'+raw).digest();
  if(!crypto.timingSafeEqual(expected,Buffer.from(signature,'hex'))) throw new HttpError(401,'Invalid signature');
  try{return JSON.parse(raw);}catch{throw new HttpError(400,'Invalid JSON');}
}
export async function applyPayment(reference,orderId,eventId) {
  const payment=await one('ebook_payments',eq('provider_reference',reference));
  if(!payment || payment.order_id!==orderId) throw new HttpError(409,'Payment mismatch');
  const verified=await snippe('/payments/'+encodeURIComponent(reference));
  const status=verified?.status;
  if(!['pending','completed','failed','expired','voided'].includes(status)) throw new HttpError(502,'Provider status haieleweki.');
  if(verified?.reference!==reference || (verified?.metadata?.order_id && verified.metadata.order_id!==orderId))
    throw new HttpError(409,'Payment reference or order mismatch');
  if(!Number.isSafeInteger(verified?.amount?.value) ||
      verified.amount.value!==payment.amount_tzs || verified.amount.currency!=='TZS')
    throw new HttpError(409,'Amount mismatch');
  if(status==='pending') return 'pending';
  await supa('/rest/v1/rpc/ebook_apply_payment_event',{method:'POST',
    body:{p_event_id:eventId,p_reference:reference,p_order_id:orderId,
      p_status:status,p_amount:payment.amount_tzs,p_currency:'TZS'}});
  return status;
}
export async function generateAccess(orderId) {
  const token=randomToken();
  await insert('ebook_access_tokens',{order_id:orderId,token_hash:sha(token),
    expires_at:new Date(Date.now()+30*24*60*60*1000).toISOString()});
  return token;
}
async function guestEmailReaderLink(order,origin){
  const secret=process.env.GUEST_READER_EMAIL_SECRET;
  if(order.user_id||order.verification_test||!isUuid(order.id)||!secret||!(/^[0-9a-f]{64}$/i.test(secret)))return null;
  const paidAt=Date.parse(order.paid_at);
  const expiresAt=paidAt+30*24*60*60*1000;
  if(!Number.isFinite(expiresAt)||expiresAt<=Date.now())return null;
  // Stable on payment retry so the same email idempotency key keeps the same body.
  // Only the hash is stored; the URL fragment is not sent in the reader HTTP request.
  const token=crypto.createHmac('sha256',Buffer.from(secret,'hex')).update('akili:guest-email:v1:'+order.id).digest('hex');
  const hash=sha(token);
  await supa('/rest/v1/ebook_access_tokens',{method:'POST',body:{order_id:order.id,token_hash:hash,
    expires_at:new Date(expiresAt).toISOString()},headers:{Prefer:'resolution=ignore-duplicates'}});
  const persisted=await one('ebook_access_tokens',eq('token_hash',hash),'order_id,expires_at,revoked_at');
  if(persisted?.order_id!==order.id||persisted.revoked_at||!(Date.parse(persisted.expires_at)>Date.now()))return null;
  return new URL('/reader.html#token='+token,origin).href;
}
export async function emailAccess(order,force=false) {
  if(order?.status!=='paid'||!process.env.RESEND_API_KEY||!process.env.EMAIL_FROM||!process.env.SITE_URL) return false;
  if(order.email_sent_at&&!force) return true;
  const book=await one('ebook_books',eq('id',order.book_id),'title');
  if(!book) throw new HttpError(404,'Kitabu hakipo.');
  let site;
  try {
    site=new URL(process.env.SITE_URL);
    if(site.protocol!=='https:'||site.username||site.password||site.pathname!=='/'||site.search||site.hash)throw Error('Invalid origin');
  }catch{throw new HttpError(503,'Anwani rasmi ya duka si sahihi.');}
  const reader=await guestEmailReaderLink(order,site.origin);
  const library=site.origin+'/my-library';
  const text=reader
    ? 'Malipo yako yamethibitishwa.\n\nSoma kitabu chako bila akaunti: '+reader+'\nKiungo ni cha binafsi na kinaisha siku 30 baada ya malipo. Kikimalizika, ingia kwa email hii: '+library+'\n\nAKILI STORE'
    : 'Malipo yako yamethibitishwa. Kitabu: '+book.title+'\n\nFungua maktaba yako: '+library+'\nIngia au jisajili kwa email hii ili kusoma kitabu chako.\n\nAKILI STORE';
  const response=await fetch('https://api.resend.com/emails',{method:'POST',
    signal:AbortSignal.timeout(12000),
    headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':force?'access-resend/'+order.id+'/'+randomToken().slice(0,12):'access/'+order.id},
    body:JSON.stringify({from:process.env.EMAIL_FROM,to:[order.customer_email],
      subject:'Kitabu chako — AKILI STORE',text})});
  if(!response.ok) {console.error('Email provider failed',response.status);return false;}
  await patch('ebook_orders',eq('id',order.id),{email_sent_at:new Date().toISOString()});
  return true;
}
