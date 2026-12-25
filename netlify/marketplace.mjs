import {payoutEnabled,payoutReadiness,adminDispatchPayout,adminReconcilePayout} from './payout-operations.mjs';
import {salesPeriod,inSalesPeriod} from './sales-period.mjs';
import {reserveWithdrawal} from './withdrawal-reservation.mjs';
import crypto from 'node:crypto';
import {authorStorefrontPath,publicAuthor} from './public-authors.mjs';
import {uploadKinds,storedBytes,pdfFiles,verifyCover} from './publication.mjs';
import {appearance,publicAuthorLink,experienceAction,experienceReady} from './experience.mjs';
import {HttpError,clean,isUuid,sha,randomToken,supa,rows,one,insert,patch,eq,assetUrl,signFile,adminUser} from './lib.mjs';
import {createProtectedReaderFile} from './reader-protection.mjs';
import {smsConfigured,emailConfigured,invitationEmailConfigured,bulkValues,sendBulk,smsAccount,connectSmsApi,connectSmsWebhook,emailInvitation,siteOrigin} from './communications.mjs';
import {authorVerifiedSms,emailAuthorBookDecision} from './author-notifications.mjs';
import {smsConfig,smsStatus} from './sms-config.mjs';
import {affiliateAction,affiliateReady,publicAffiliateVisit} from './affiliates.mjs';

const AUTHOR_WITHDRAWAL_MIN_TZS=10000, AUTHOR_WITHDRAWAL_FEE_TZS=2000;
// Financial totals cannot rely on one PostgREST response: its configured row cap
// can be lower than the requested limit. Only an empty page proves completion.
async function walletRows(table, fields, scope){
  const result=[];
  let after='';
  for(let page=0;page<512;page++){
    const batch=await rows(table,'select=id,'+fields+(scope?'&'+scope:'')+'&order=id.asc&limit=500'+(after?'&id=gt.'+after:''));
    if(!Array.isArray(batch))break;
    if(!batch.length)return result;
    for(const row of batch){
      const id=typeof row?.id==='string'?row.id.toLowerCase():'';
      if(!isUuid(id)||id<=after)throw new HttpError(502,'Taarifa za salio hazijakamilika. Jaribu tena.');
      after=id;
      result.push(row);
    }
  }
  throw new HttpError(502,'Taarifa za salio hazijakamilika. Jaribu tena.');
}
const newestFirst=(a,b)=>(Date.parse(b.created_at)||0)-(Date.parse(a.created_at)||0);
const authorLedgerScope=id=>eq('author_id',id)+'&account=in.(author,author_adjustment,author_reversal)';

const uuid=value=>{if(!isUuid(value))throw new HttpError(400,'Kitambulisho si sahihi.');return value;};
const body=event=>{if((event.body||'').length>40000)throw new HttpError(413,'Taarifa ni nyingi.');try{return JSON.parse(event.body||'{}');}catch{throw new HttpError(400,'Taarifa si sahihi.');}};
export const publicBook=b=>({id:b.id,slug:b.slug,title:b.title,subtitle:b.subtitle,description:b.description,price_tzs:b.price_tzs,cover_url:assetUrl(b.cover_path),author_name:b.author_name,author_path:b.status==='published'?authorStorefrontPath(b.author_id):'',category:b.category,language:b.language,page_count:b.page_count,created_at:b.created_at,has_preview:!!b.preview_path,can_share:b.status==='published'&&typeof b.slug==='string'&&b.slug.length<=100&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(b.slug)});
const safeUser=u=>({id:u.id,email:u.email,display_name:u.profile.display_name,phone:u.profile.phone,bio:u.profile.bio,role:u.isAdmin?'admin':u.profile.role,status:u.profile.status,appearance:{}});
export async function currentUser(event,{optional=false}={}){
 const token=String(event.headers?.authorization||event.headers?.Authorization||'').replace(/^Bearer\s+/i,'');
 if(!token){if(optional)return null;throw new HttpError(401,'Ingia kwenye akaunti yako kuendelea.');}
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)throw new HttpError(503,'Huduma ya akaunti haipatikani kwa sasa.');
 const response=await fetch(url+'/auth/v1/user',{headers:{apikey:key,Authorization:'Bearer '+token},signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new HttpError(401,'Session imeisha. Ingia tena.');
 const u=await response.json();
 if(!isUuid(u.id)||!u.email_confirmed_at)throw new HttpError(403,'Thibitisha email yako kwanza.');
 const [profile,admin]=await Promise.all([one('akili_profiles',eq('user_id',u.id)),one('ebook_admins',eq('user_id',u.id))]);
 u.profile=profile;
 if(!profile){
   await supa('/rest/v1/akili_profiles',{method:'POST',body:{user_id:u.id,display_name:clean(u.user_metadata?.full_name||u.user_metadata?.name||u.email.split('@')[0],100)},headers:{Prefer:'resolution=ignore-duplicates'}});
   u.profile=await one('akili_profiles',eq('user_id',u.id));
 }
 u.isAdmin=!!admin;
 if(u.profile.status!=='active'||u.profile.deleted_at)throw new HttpError(403,'Akaunti hii imesitishwa. Wasiliana na msaada.');
 if(u.profile.email!==u.email.toLowerCase())await patch('akili_profiles',eq('user_id',u.id),{email:u.email.toLowerCase()});
 return u;
}
const audit=(u,action,target,details={})=>insert('akili_audit_logs',{actor_id:u.id,action,target_id:target||null,details});
const notify=(user_id,title,body='',href='/my-library')=>user_id?insert('akili_notifications',{user_id,title,body,href}):Promise.resolve();
const authorizeAuthor=u=>{if(!u.isAdmin&&u.profile.role!=='author')throw new HttpError(403,'Eneo hili ni la waandishi walioalikwa.');};
async function ownBook(u,id){
 authorizeAuthor(u);const book=await one('ebook_books',eq('id',uuid(id)));
 if(!book)throw new HttpError(404,'Kitabu hakijapatikana.');
 if(!u.isAdmin&&book.author_id!==u.id)throw new HttpError(403,'Huna ruhusa kwa kitabu hiki.');
 return book;
}
export async function entitled(u,id){
 uuid(id);const grant=await experienceReady()?await one('akili_book_grants',eq('user_id',u.id)+'&'+eq('book_id',id)+'&revoked_at=is.null'):null;
 if(grant)return {...grant,source:'admin'};
 const access=await one('akili_entitlements',eq('user_id',u.id)+'&'+eq('book_id',uuid(id))+'&revoked_at=is.null');
 if(!access)throw new HttpError(403,'Nunua kitabu hiki kwanza.');
 const order=await one('ebook_orders',eq('id',access.order_id));
 if(order?.status!=='paid'||order.user_id!==u.id||order.book_id!==id)throw new HttpError(403,'Malipo hayajathibitishwa.');
 return access;
}
export async function validatePublication(b){
 if(!b.title?.trim()||!b.author_id||!b.author_name?.trim()||!b.category?.trim()||!Number.isSafeInteger(b.price_tzs)||b.price_tzs<500||!b.cover_path||!b.pdf_path)
   throw new HttpError(400,'Kamilisha jina, mwandishi, kundi, bei, jalada na PDF kamili kabla ya kuchapisha.');
 const author=await one('akili_profiles',eq('user_id',b.author_id));
 if(!author||author.status!=='active'||author.deleted_at||(author.role!=='author'&&!await one('ebook_admins',eq('user_id',b.author_id))))
   throw new HttpError(400,'Mwandishi lazima awe na akaunti iliyoidhinishwa na inayofanya kazi.');
 const [cover,files]=await Promise.all([storedBytes('ebook-assets',b.cover_path,uploadKinds.cover.max,'Jalada'),pdfFiles(b)]);
 await verifyCover(cover);
 return files;
}
const textFields=['slug','title','subtitle','description','author_name','category','language','cover_path','pdf_path','preview_path'];
function bookValues(b){
 const v={};for(const k of textFields)if(Object.hasOwn(b,k))v[k]=clean(b[k],k==='description'?10000:300);
 if(Object.hasOwn(v,'slug')){v.slug=v.slug.toLowerCase();if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.slug)||v.slug.length>100)throw new HttpError(400,'Tumia kiungo kifupi chenye herufi ndogo na vistari.');}
 if(Object.hasOwn(b,'price_tzs')){v.price_tzs=Number(b.price_tzs);if(!Number.isSafeInteger(v.price_tzs)||v.price_tzs<500)throw new HttpError(400,'Bei iwe angalau TSh 500.');}
 if(Object.hasOwn(b,'page_count')){v.page_count=b.page_count?Number(b.page_count):null;if(v.page_count!==null&&(!Number.isInteger(v.page_count)||v.page_count<1||v.page_count>20000))throw new HttpError(400,'Idadi ya kurasa si sahihi.');}
 for(const k of ['cover_path','pdf_path','preview_path'])if(v[k]&&!/^[-\w/]+\.(png|jpg|jpeg|webp|pdf)$/.test(v[k]))throw new HttpError(400,'Faili si sahihi.');
 return v;
}
export async function marketplace(event,action){
 const method=event.httpMethod;
 if(action==='affiliate-visit'&&method==='GET')return publicAffiliateVisit(event.queryStringParameters||{},event.headers||{});
 if(action==='catalog'&&method==='GET'){
   const [books,settings]=await Promise.all([rows('ebook_books','select=*&status=eq.published&order=featured.desc,created_at.desc&limit=250'),one('ebook_site_settings','id=eq.1')]);
   return {experience_ready:await experienceReady(),books:books.map(publicBook),settings:{site_name:'AKILI STORE',hero_title:settings?.hero_title,hero_description:settings?.hero_description,primary_color:settings?.primary_color,contact:settings?.contact,support_email:settings?.support_email,about_author:settings?.about_author,about_book:settings?.about_book,contents:settings?.contents,author_avatar:assetUrl(settings?.logo_path),appearance:settings?.appearance||{design:'classic',mode:'normal'}},payments_enabled:process.env.SNIPPE_PAYMENTS_ENABLED==='true'};
 }
 if(action==='catalog-page'&&method==='POST'){
   const params=body(event);
   const page=Number(params.page||1),limit=24;
   if(!Number.isSafeInteger(page)||page<1||page>1000)throw new HttpError(400,'Ukurasa wa vitabu si sahihi.');
   const category=clean(params.category,90);
   const q=clean(params.q,80).normalize('NFKC').replace(/[^\p{L}\p{N}\s-]/gu,' ').replace(/\s+/g,' ').trim();
   const sort={new:'featured.desc,created_at.desc,id.asc',low:'price_tzs.asc,id.asc',high:'price_tzs.desc,id.asc',az:'title.asc,id.asc'}[params.sort]||'featured.desc,created_at.desc,id.asc';
   let query='select=*&status=eq.published&order='+sort+'&offset='+((page-1)*limit)+'&limit='+(limit+1);
   if(category)query+='&'+eq('category',category);
   if(q){
     const pattern=encodeURIComponent('*'+q+'*');
     query+='&or=(title.ilike.'+pattern+',author_name.ilike.'+pattern+',description.ilike.'+pattern+',category.ilike.'+pattern+')';
   }
   const books=await rows('ebook_books',query);
   return {books:books.slice(0,limit).map(publicBook),hasMore:books.length>limit,page};
 }
 if(action==='public-book'&&method==='POST'){
   const slug=String(body(event).slug||'');
   if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>100)throw new HttpError(404,'Kitabu hakipatikani.');
   const book=await one('ebook_books',eq('slug',slug)+'&status=eq.published');
   if(!book)throw new HttpError(404,'Kitabu hakipatikani.');
   return {book:publicBook(book)};
 }
 if(action==='appearance'&&method==='GET'){
   const settings=await one('ebook_site_settings','id=eq.1','appearance,primary_color');
   return {appearance:settings?.appearance||{design:'classic',mode:'normal'},primary_color:settings?.primary_color||'#1D4ED8'};
 }
 if(action==='preview'&&method==='POST'){
   const b=body(event),book=await one('ebook_books',eq('id',uuid(b.bookId)));
   if(!book||book.status!=='published'||!book.preview_path)throw new HttpError(404,'Sampuli ya kitabu hiki haijawekwa bado.');
   return {url:await signFile('ebook-previews',book.preview_path,300),title:book.title};
 }
 if(action==='book-reviews'&&['GET','POST'].includes(method)){
   const id=uuid(method==='POST'?body(event).bookId:event.queryStringParameters?.bookId);
   const book=await one('ebook_books',eq('id',id),'status');if(book?.status!=='published')throw new HttpError(404,'Kitabu hakipo.');
   const reviews=await rows('akili_reviews','select=rating,body,created_at&'+eq('book_id',id)+'&status=eq.published&order=created_at.desc&limit=30');
   return {reviews};
 }
 if(action==='author-link'&&method==='POST')return publicAuthorLink(body(event).token);
 if(action==='public-author'&&['GET','POST'].includes(method)){
   const query=method==='POST'?body(event):event.queryStringParameters||{};
   const {author,books,canonical_path}=await publicAuthor({authorId:query.authorId,slug:query.slug});
   return {author,books:books.map(publicBook),canonical_path};
 }
 if(!action.startsWith('market-'))return undefined;
 const u=await currentUser(event),b=method==='POST'?body(event):{};
 const affiliateResult=await affiliateAction(u,action,b,method);if(affiliateResult!==undefined)return affiliateResult;
 const experience=await experienceAction(u,action,b,method);if(experience!==undefined)return experience;
 if(action==='market-me'&&method==='GET'){
   const [unread]=await Promise.all([rows('akili_notifications','select=id&'+eq('user_id',u.id)+'&read_at=is.null&limit=99')]);
   const pending=!u.isAdmin&&u.profile.role==='reader'?await one('akili_author_invitations',eq('email',u.email.toLowerCase())+'&accepted_at=is.null&expires_at=gt.'+encodeURIComponent(new Date().toISOString())+'&order=created_at.desc','id'):null;
   return {user:{...safeUser(u),author_invitation:pending?.id||null,unread_notifications:unread.length}};
 }
 if(action==='market-profile'&&method==='POST'){
   const display_name=clean(b.display_name,100);if(display_name.length<2)throw new HttpError(400,'Jaza jina lako.');
   await patch('akili_profiles',eq('user_id',u.id),{display_name,phone:clean(b.phone,25),bio:clean(b.bio,1500)});
   return {saved:true};
 }
 if(action==='market-library'&&method==='GET'){
   // Bind historical paid guest orders only after the email has been verified by Auth.
   await patch('ebook_orders',eq('customer_email',u.email.toLowerCase())+'&user_id=is.null&status=eq.paid',{user_id:u.id});
   const orders=await rows('ebook_orders','select=id,book_id,status,created_at,paid_at,amount_tzs&'+eq('user_id',u.id)+'&status=eq.paid&order=paid_at.desc');
   // The webhook has usually created this entitlement already. Match the
   // business unique key rather than the generated primary-key UUID.
   for(const o of orders)await supa('/rest/v1/akili_entitlements?on_conflict=user_id,book_id',{method:'POST',body:{user_id:u.id,book_id:o.book_id,order_id:o.id},headers:{Prefer:'resolution=ignore-duplicates'}});
   const [access,grants,progress]=await Promise.all([rows('akili_entitlements','select=book_id,created_at&'+eq('user_id',u.id)+'&revoked_at=is.null'),experienceReady().then(ready=>ready?rows('akili_book_grants','select=book_id,created_at&'+eq('user_id',u.id)+'&revoked_at=is.null'):[]),rows('akili_reading_progress','select=book_id,page,total_pages&'+eq('user_id',u.id))]);
   const paid=new Set(orders.map(o=>o.book_id)),books=[],seen=new Set();
   for(const a of [...grants.map(x=>({...x,source:'admin'})),...access]){if(seen.has(a.book_id)||a.source!=='admin'&&!paid.has(a.book_id))continue;const book=await one('ebook_books',eq('id',a.book_id));if(book){seen.add(a.book_id);books.push({...publicBook(book),access_source:a.source||'purchase',purchased_at:a.created_at,progress:progress.find(p=>p.book_id===book.id)||null});}}
   return {books};
 }
 if(action==='market-orders'&&method==='GET')return {orders:await rows('ebook_orders','select=id,book_id,amount_tzs,currency,status,created_at,paid_at,verification_test&'+eq('user_id',u.id)+'&order=created_at.desc&limit=200')};
 if(action==='market-purchase'&&method==='POST'){
   const order=await one('ebook_orders',eq('id',uuid(b.orderId))+'&'+eq('user_id',u.id),'id,book_id,amount_tzs,currency,status,paid_at,user_id');
   if(!order||order.user_id!==u.id)throw new HttpError(404,'Oda haijapatikana kwenye akaunti hii.');
   const book=await one('ebook_books',eq('id',order.book_id));
   if(!book)throw new HttpError(404,'Kitabu hakijapatikana. Wasiliana na msaada.');
   if(order.status==='paid')await entitled(u,order.book_id);
   return {order:{id:order.id,book_id:order.book_id,amount_tzs:order.amount_tzs,status:order.status,paid_at:order.paid_at},book:publicBook(book)};
 }
 if(action==='market-access'&&method==='POST'){
   const a=await entitled(u,b.bookId),book=await one('ebook_books',eq('id',a.book_id));
   if(!book?.pdf_path)throw new HttpError(404,'PDF haipatikani. Tafadhali wasiliana na msaada.');
   if(b.purpose==='download')throw new HttpError(403,'Upakuaji wa PDF asili umezimwa. Soma nakala yenye alama ya ulinzi ndani ya AKILI STORE.');
   if(b.purpose&&b.purpose!=='read')throw new HttpError(400,'Aina ya usomaji si sahihi.');
   const [progress,order]=await Promise.all([
     one('akili_reading_progress',eq('user_id',u.id)+'&'+eq('book_id',book.id)),
     a.order_id?one('ebook_orders',eq('id',a.order_id)):Promise.resolve(null)
   ]);
   const protectedFile=await createProtectedReaderFile({book,order,user:u});
   if(a.order_id)await insert('ebook_access_events',{order_id:a.order_id,event_type:'reader_open'});
   else await audit(u,'access.read',book.id,{watermark_ref:protectedFile.reference});
   return {title:book.title,url:protectedFile.url,slug:book.slug,can_share:publicBook(book).can_share,page:progress?.page||1,progress_revision:progress?.updated_at||null,reader_scope:sha('reader:'+u.id+':'+book.id),protected:true,watermark_ref:protectedFile.reference,appearance:{}};
 }
 if(action==='market-progress'&&method==='POST'){
   await entitled(u,b.bookId);
   const page=Number(b.page),total_pages=Number(b.total_pages);
   if(!Number.isInteger(page)||!Number.isInteger(total_pages)||page<1||page>total_pages||total_pages>20000)throw new HttpError(400,'Ukurasa si sahihi.');
   const scope=eq('user_id',u.id)+'&'+eq('book_id',b.bookId);
   // New readers compare the revision they read, rather than silently overwriting
   // a different device's progress. Keep the old API contract for cached clients.
   if(Object.hasOwn(b,'revision')){
     if(b.reader_scope!==sha('reader:'+u.id+':'+b.bookId))throw new HttpError(403,'Akaunti ya usomaji imebadilika.');
     if(b.revision!==null&&(typeof b.revision!=='string'||b.revision.length>40||!Number.isFinite(Date.parse(b.revision))))throw new HttpError(400,'Hali ya usomaji si sahihi.');
     const next=new Date(Math.max(Date.now(),b.revision===null?0:Date.parse(b.revision)+1)).toISOString();
     const values={page,total_pages,updated_at:next};
     const changed=b.revision===null
       ? await supa('/rest/v1/akili_reading_progress?on_conflict=user_id,book_id',{method:'POST',body:{user_id:u.id,book_id:b.bookId,...values},headers:{Prefer:'resolution=ignore-duplicates,return=representation'}})
       : await patch('akili_reading_progress',scope+'&'+eq('updated_at',b.revision),values);
     if(changed?.length===1)return {saved:true,revision:changed[0].updated_at};
     const current=await one('akili_reading_progress',scope,'page,total_pages,updated_at');
     // A lost response after a successful write can be retried without a conflict.
     if(current?.page===page&&current?.total_pages===total_pages)return {saved:true,revision:current.updated_at};
     return {saved:false,conflict:true,page:current?.page||1,revision:current?.updated_at||null};
   }
   await supa('/rest/v1/akili_reading_progress?on_conflict=user_id,book_id',{method:'POST',body:{user_id:u.id,book_id:b.bookId,page,total_pages,updated_at:new Date().toISOString()},headers:{Prefer:'resolution=merge-duplicates'}});return {saved:true};
 }
 if(action==='market-review'&&method==='POST'){
   const bookId=uuid(b.bookId);
   const access=await one('akili_entitlements',eq('user_id',u.id)+'&'+eq('book_id',bookId)+'&revoked_at=is.null');
   const purchase=access?await one('ebook_orders',eq('id',access.order_id),'id,user_id,book_id,status,verification_test'):null;
   if(!purchase||purchase.user_id!==u.id||purchase.book_id!==bookId||purchase.status!=='paid'||purchase.verification_test===true)throw new HttpError(403,'Maoni yanaruhusiwa kwa wanunuzi waliothibitishwa.');
   const rating=Number(b.rating),text=clean(b.body,2000);
   if(!Number.isInteger(rating)||rating<1||rating>5||text.length<10)throw new HttpError(400,'Weka alama na andika maoni yenye angalau herufi 10.');
   await supa('/rest/v1/akili_reviews?on_conflict=user_id,book_id',{method:'POST',body:{user_id:u.id,book_id:b.bookId,rating,body:text,status:'pending'},headers:{Prefer:'resolution=merge-duplicates'}});return {saved:true};
 }
 if(action==='market-notifications'&&method==='GET')return {notifications:await rows('akili_notifications','select=*&'+eq('user_id',u.id)+'&order=created_at.desc&limit=60')};
 if(action==='market-notifications-read'&&method==='POST'){await patch('akili_notifications',eq('user_id',u.id)+'&read_at=is.null',{read_at:new Date().toISOString()});return {saved:true};}
 if(action==='market-support'&&method==='GET')return {tickets:await rows('akili_support_tickets','select=*&'+eq('user_id',u.id)+'&order=created_at.desc&limit=50')};
 if(action==='market-support'&&method==='POST'){
   const subject=clean(b.subject,160),message=clean(b.message,4000);if(subject.length<3||message.length<10)throw new HttpError(400,'Jaza kichwa na maelezo ya ombi.');
   const recent=await rows('akili_support_tickets','select=id&'+eq('user_id',u.id)+'&created_at=gte.'+encodeURIComponent(new Date(Date.now()-3600000).toISOString())+'&limit=5');
   if(recent.length>=5)throw new HttpError(429,'Maombi yako yamepokelewa. Subiri majibu kabla ya kutuma mengine.');
   await insert('akili_support_tickets',{user_id:u.id,subject,message});return {saved:true};
 }
 if(method==='POST'&&['market-accept-invite','market-accept-email-invite'].includes(action)){
   const byToken=action==='market-accept-invite';
   if(byToken&&(typeof b.token!=='string'||!/^[a-f0-9]{64}$/.test(b.token)))throw new HttpError(400,'Mwaliko si sahihi.');
   const filter=byToken?eq('token_hash',sha(b.token)):eq('id',uuid(b.id));
   const invite=await one('akili_author_invitations',filter,'id,email,token_hash,expires_at,accepted_at');
   const expires=Date.parse(invite?.expires_at);
   if(!invite||typeof invite.email!=='string'||invite.email.toLowerCase()!==u.email.toLowerCase()||invite.accepted_at||
      !Number.isFinite(expires)||expires<=Date.now()||!invite.token_hash)
     throw new HttpError(403,'Mwaliko huu haupatikani kwa akaunti hii. Ingia kwa email iliyoalikwa, au omba mwaliko mpya.');
   // The RPC still makes the final decision under lock; the lookup only provides actionable feedback.
   const accepted=await supa('/rest/v1/rpc/akili_accept_invitation',{method:'POST',body:{p_user_id:u.id,p_token_hash:invite.token_hash}});
   if(accepted!==true)throw new HttpError(502,'Haijawezekana kuthibitisha mwaliko. Fungua akaunti yako tena kabla ya kujaribu.');
   await audit(u,'author.accepted',invite.id);
   try{await authorVerifiedSms(u.id);}catch(error){console.error('Author verification SMS unavailable',error?.name||'provider_error');}
   return {accepted:true};
 }
 if(action==='market-author-activity'&&method==='POST'){
   authorizeAuthor(u);
   const limit=25;
   let cursor='';
   if(b.before!==undefined){
     const value=typeof b.before==='string'?b.before.split('|'):[];
     if(value.length!==2||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(value[0])||!Number.isFinite(Date.parse(value[0]))||!isUuid(value[1]))
       throw new HttpError(400,'Kipimo cha ukurasa si sahihi.');
     const stamp=encodeURIComponent(value[0]),id=value[1];
     cursor='&or=(created_at.lt.'+stamp+',and(created_at.eq.'+stamp+',id.lt.'+id+'))';
   }
   const query='select=id,book_id,amount_tzs,paid_at,created_at,ebook_books!inner(id,title,author_id)&'+
      eq('ebook_books.author_id',u.id)+'&status=eq.paid&verification_test=eq.false&order=created_at.desc,id.desc&limit='+(limit+1)+cursor;
   const found=(await rows('ebook_orders',query)).filter(row=>row.ebook_books?.author_id===u.id&&row.ebook_books.id===row.book_id);
   const page=found.slice(0,limit),last=page.at(-1);
   return {sales:page.map(row=>({id:row.id,book_id:row.book_id,title:row.ebook_books.title,amount_tzs:row.amount_tzs,paid_at:row.paid_at||row.created_at})),
     next:found.length>limit?last.created_at+'|'+last.id:null};
 }
 if(action==='market-author-sales-summary'&&method==='GET'){
   authorizeAuthor(u);
   const period=salesPeriod(event.queryStringParameters||{});
   const books=await walletRows('ebook_books','title,author_id,status',eq('author_id',u.id));
   const byBook=new Map(books.filter(x=>x.author_id===u.id).map(x=>[x.id,{book_id:x.id,title:x.title,status:x.status,orders:0,gross_tzs:0}]));
   const paid=await walletRows('ebook_orders','book_id,amount_tzs,status,verification_test,paid_at,ebook_books!inner(id,author_id)',eq('ebook_books.author_id',u.id)+'&status=eq.paid&verification_test=eq.false'+period.scope);
   for(const order of paid){
     if(order.status!=='paid'||order.verification_test!==false||order.ebook_books?.author_id!==u.id||order.ebook_books?.id!==order.book_id||!inSalesPeriod(order,period))continue;
     const target=byBook.get(order.book_id);if(!target)continue;
     if(!Number.isSafeInteger(order.amount_tzs)||order.amount_tzs<0)throw new HttpError(502,'Taarifa za mauzo hazijakamilika.');
     target.orders++;target.gross_tzs+=order.amount_tzs;
   }
   const sales=[...byBook.values()].sort((a,b)=>b.gross_tzs-a.gross_tzs||a.title.localeCompare(b.title));
   return {period:{from:period.from,to:period.to,timezone:'Africa/Dar_es_Salaam'},sales,order_count:sales.reduce((n,b)=>n+b.orders,0),gross_tzs:sales.reduce((n,b)=>n+b.gross_tzs,0)};
 }
 if(action==='market-book-versions'&&method==='POST'){
   const book=await ownBook(u,b.bookId);
   const history=await rows('akili_product_versions','select=id,book_id,created_at,snapshot&'+eq('book_id',book.id)+'&order=created_at.desc,id.desc&limit=50');
   return {versions:history.filter(v=>v.book_id===book.id&&v.snapshot?.author_id===book.author_id).map(v=>({id:v.id,created_at:v.created_at,title:v.snapshot.title,price_tzs:v.snapshot.price_tzs,status:v.snapshot.status,category:v.snapshot.category,page_count:v.snapshot.page_count})),limit:50};
 }
 if(action==='market-author-data'&&method==='GET'){
   authorizeAuthor(u);
   const [books,ledgerRows,withdrawals,settings]=await Promise.all([rows('ebook_books','select=*&'+eq('author_id',u.id)+'&order=created_at.desc'),walletRows('akili_ledger','account,order_id,amount_tzs,created_at',authorLedgerScope(u.id)),walletRows('akili_withdrawals','user_id,amount_tzs,fee_tzs,phone,status,reference,note,created_at,processed_at',eq('user_id',u.id)),one('ebook_site_settings','id=eq.1','withdrawal_min_tzs,withdrawal_fee_tzs')]);
   // Dashboard activity needs order totals, not customer contact data. CRM disclosure
   // requires a separate authorized consent-aware workflow.
   const customerOrders=books.length?await rows('ebook_orders','select=id,book_id,amount_tzs,currency,status,created_at,paid_at&book_id=in.('+books.map(x=>x.id).join(',')+')&status=eq.paid&verification_test=eq.false&order=created_at.desc&limit=1000'):[];
   const signedAmount=entry=>entry.account==='author_reversal'?-entry.amount_tzs:entry.amount_tzs;
   const sales=new Map();
   for(const entry of ledgerRows){
     if(entry.account!=='author'||!entry.order_id)continue;
     const prior=sales.get(entry.order_id);
     if(!prior)sales.set(entry.order_id,{order_id:entry.order_id,amount_tzs:entry.amount_tzs,created_at:entry.created_at});
     else {prior.amount_tzs+=entry.amount_tzs;if(Date.parse(entry.created_at)<Date.parse(prior.created_at))prior.created_at=entry.created_at;}
   }
   // Order-linked adjustments and reversals belong to the original order.
   // Entries without an order still count in wallet totals, never as a sale.
   for(const entry of ledgerRows){
     if(!['author_adjustment','author_reversal'].includes(entry.account))continue;
     const sale=sales.get(entry.order_id);
     if(sale)sale.amount_tzs+=signedAmount(entry);
   }
   const ledger=[...sales.values()].sort(newestFirst);
   const earned=ledgerRows.filter(x=>['author','author_adjustment','author_reversal'].includes(x.account)).reduce((s,x)=>s+signedAmount(x),0);
   const reserved=withdrawals.filter(x=>['pending','paid'].includes(x.status)).reduce((s,x)=>s+x.amount_tzs,0);
   return {books:books.map(x=>({...x,cover_url:assetUrl(x.cover_path)})),ledger,transactions:ledgerRows.map(x=>({id:x.id,account:x.account,order_id:x.order_id,amount_tzs:signedAmount(x),created_at:x.created_at})).sort(newestFirst),customerOrders:customerOrders.filter(o=>o.status==='paid'&&books.some(book=>book.id===o.book_id)).map(({id,book_id,amount_tzs,currency,status,created_at,paid_at})=>({id,book_id,amount_tzs,currency,status,created_at,paid_at})),withdrawals:withdrawals.sort(newestFirst),balance:{earned,available:earned-reserved,pending:withdrawals.filter(x=>x.status==='pending').reduce((s,x)=>s+x.amount_tzs,0),withdrawn:withdrawals.filter(x=>x.status==='paid').reduce((s,x)=>s+x.amount_tzs-x.fee_tzs,0)},policy:{...settings,withdrawal_min_tzs:AUTHOR_WITHDRAWAL_MIN_TZS,withdrawal_fee_tzs:AUTHOR_WITHDRAWAL_FEE_TZS}};
 }
 if(action==='market-save-book'&&method==='POST'){
   authorizeAuthor(u);const existing=b.id?await ownBook(u,b.id):null;
   if(!clean(b.slug,300))b.slug=existing?.slug||(b.title?clean(b.title,200).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100).replace(/-$/,''):'');
   const v=bookValues(b);if(!v.title||!v.slug||v.price_tzs===undefined)throw new HttpError(400,'Jaza jina, kiungo na bei.');
   const collision=await one('ebook_books',eq('slug',v.slug),'id');if(collision&&collision.id!==existing?.id)throw new HttpError(409,'Kiungo hiki kimetumika. Ongeza neno jingine kwenye kiungo.');
   const id=existing?.id||crypto.randomUUID();
   for(const k of ['pdf_path','cover_path','preview_path'])if(!u.isAdmin&&v[k]&&!v[k].startsWith(id+'/'))throw new HttpError(403,'Faili halihusiani na kitabu hiki.');
   v.updated_at=new Date().toISOString();v.author_id=existing?.author_id||u.id;v.author_name=v.author_name||existing?.author_name||u.profile.display_name;v.status=existing?.status==='published'?'published':'draft';
   if(v.status==='published')Object.assign(v,await validatePublication({...existing,...v}));
   if(existing)await insert('akili_product_versions',{book_id:id,actor_id:u.id,snapshot:existing});
   const result=existing?await patch('ebook_books',eq('id',id),v):await insert('ebook_books',{id,...v});
   await audit(u,'book.saved',id);return {book:result[0]};
 }
 if(action==='market-submit-book'&&method==='POST'){
   const book=await ownBook(u,b.id);
   if(book.status==='published')return {published:true,already_published:true};
   if(!['draft','changes_requested','rejected','submitted','published'].includes(book.status))throw new HttpError(409,'Rejesha kitabu kwenye rasimu kabla ya kukichapisha.');
   const verified=await validatePublication(book);
   await insert('akili_product_versions',{book_id:book.id,actor_id:u.id,snapshot:book});
   await patch('ebook_books',eq('id',book.id),{...verified,status:'published',moderation_note:'',updated_at:new Date().toISOString()});
   await audit(u,'book.published',book.id,{self_published:true});
   await notify(u.id,'Kitabu chako kipo dukani',book.title,'/book/'+book.slug);
   return {published:true};
 }
 if(action==='market-upload'&&method==='POST'){
   authorizeAuthor(u);const kind=clean(b.kind,20);const book=await ownBook(u,b.bookId);
   if(!u.isAdmin&&!['draft','changes_requested','rejected','submitted','published'].includes(book.status))throw new HttpError(409,'Faili la kitabu hiki haliwezi kubadilishwa sasa.');
   const image=kind==='cover',bucket=image?'ebook-assets':kind==='pdf'?'ebook-pdfs':kind==='preview'?'ebook-previews':null;
   const mime=clean(b.mime,100).split(';')[0].trim().toLowerCase();
   const ext=image?({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'})[mime]:mime==='application/pdf'?'pdf':null;
   const max=kind==='pdf'?52428800:10485760;
   if(!bucket||!ext)throw new HttpError(400,'Tumia PNG, JPG au WebP kwa jalada, na PDF kwa kitabu.');
   if(!Number.isSafeInteger(b.size)||b.size<1||b.size>max)throw new HttpError(400,kind==='pdf'?'PDF kamili liwe hadi MB 50.':'Jalada au sampuli iwe hadi MB 10.');
   const path=book.id+'/'+crypto.randomUUID()+'.'+ext;
   const signed=await supa('/storage/v1/object/upload/sign/'+bucket+'/'+path,{method:'POST',body:{upsert:true}});
   if(!signed?.url)throw new HttpError(502,'Upload haijaandaliwa.');return {path,url:new URL('/storage/v1'+signed.url,process.env.SUPABASE_URL).href};
 }
 if(action==='market-complete-upload'&&method==='POST'){
   const book=await ownBook(u,b.bookId),kind=clean(b.kind,20),spec=uploadKinds[kind];
   if(!u.isAdmin&&!['draft','changes_requested','rejected','submitted','published'].includes(book.status))throw new HttpError(409,'Faili la kitabu hiki haliwezi kubadilishwa sasa.');
   if(!spec||typeof b.path!=='string'||!b.path.startsWith(book.id+'/')||!new RegExp('^'+book.id+'/[a-zA-Z0-9_-]+\\.(png|jpg|jpeg|webp|pdf)$').test(b.path))throw new HttpError(403,'Faili halihusiani na kitabu hiki.');
   const bytes=await storedBytes(spec.bucket,b.path,spec.max,kind==='cover'?'Jalada':kind==='pdf'?'PDF kamili':'Sampuli');
   let update={[spec.field]:b.path};
   if(kind==='cover')await verifyCover(bytes);
   else if(kind==='pdf')Object.assign(update,await pdfFiles({...book,pdf_path:b.path},{fullBytes:bytes,replacePreview:true}));
   else{
     if(!book.pdf_path)throw new HttpError(400,'Pakia PDF kamili kwanza. Sampuli itaandaliwa yenyewe.');
     Object.assign(update,await pdfFiles({...book,preview_path:b.path},{sampleBytes:bytes}));
   }
   update.updated_at=new Date().toISOString();
   await insert('akili_product_versions',{book_id:book.id,actor_id:u.id,snapshot:book});
   const result=await patch('ebook_books',eq('id',book.id),update);
   await audit(u,'book.file_uploaded',book.id,{kind});
   return {book:{...result[0],cover_url:assetUrl(result[0].cover_path)},preview_generated:!!update.preview_path&&(kind==='pdf'||kind==='preview'&&update.preview_path!==b.path)};
 }
 if(action==='market-inspect-file'&&method==='POST'){
   const book=await ownBook(u,b.bookId);if(!['pdf','preview'].includes(b.kind))throw new HttpError(400,'Faili si sahihi.');
   const path=b.kind==='pdf'?book.pdf_path:book.preview_path;if(!path)throw new HttpError(404,'Faili halipo.');return {url:await signFile(b.kind==='pdf'?'ebook-pdfs':'ebook-previews',path,300)};
 }
 if(action==='market-withdraw'&&method==='POST'){
   authorizeAuthor(u);
   return reserveWithdrawal(u.id,b,'author',AUTHOR_WITHDRAWAL_MIN_TZS);
 }
 if(!action.startsWith('market-admin-'))throw new HttpError(404,'Huduma haijapatikana.');
 if(!u.isAdmin)throw new HttpError(403,'Huna ruhusa ya admin.');
 if(action==='market-admin-payout-readiness'&&method==='GET')return payoutReadiness();
 if(action==='market-admin-payout-dispatch'&&method==='POST')return adminDispatchPayout(u,b);
 if(action==='market-admin-payout-reconcile'&&method==='POST')return adminReconcilePayout(u,b);
 if(action==='market-admin-financial-summary'&&method==='GET'){
   const [orders,ledger,withdrawals]=await Promise.all([
     walletRows('ebook_orders','amount_tzs,status,verification_test','status=eq.paid&verification_test=eq.false'),
     walletRows('akili_ledger','account,amount_tzs',''),
     walletRows('akili_withdrawals','status,amount_tzs,fee_tzs','')
   ]);
   const sum=(records,field)=>records.reduce((n,r)=>{
     if(!Number.isSafeInteger(r[field])||!Number.isSafeInteger(n+r[field]))throw new HttpError(502,'Taarifa za fedha hazijakamilika.');
     return n+r[field];
   },0);
   const paid=orders.filter(x=>x.status==='paid'&&x.verification_test===false);
   const accounts=[...new Set(ledger.map(x=>x.account))].sort().map(account=>({account,amount_tzs:sum(ledger.filter(x=>x.account===account),'amount_tzs')}));
   const requests=['pending','paid','declined'].map(status=>{
     const found=withdrawals.filter(x=>x.status===status);
     return {status,count:found.length,amount_tzs:sum(found,'amount_tzs'),fee_tzs:sum(found,'fee_tzs')};
   });
   return {paid_count:paid.length,gross_tzs:sum(paid,'amount_tzs'),accounts,withdrawals:requests};
 }
 if(action==='market-admin-author-balance'&&method==='POST'&&!Object.hasOwn(b,'target_balance_tzs')){
    const authorId=uuid(b.userId),profile=await one('akili_profiles',eq('user_id',authorId));
    if(!profile||profile.role!=='author')throw new HttpError(404,'Mwandishi hajapatikana.');
    const [ledger,withdrawals]=await Promise.all([
      walletRows('akili_ledger','account,amount_tzs',authorLedgerScope(authorId)),
      walletRows('akili_withdrawals','amount_tzs,fee_tzs,status',eq('user_id',authorId))
    ]);
    const earned=ledger.reduce((s,x)=>s+(x.account==='author_reversal'?-x.amount_tzs:x.amount_tzs),0);
    const reserved=withdrawals.filter(x=>['pending','paid'].includes(x.status)).reduce((s,x)=>s+x.amount_tzs,0);
    return {author:{user_id:authorId,display_name:profile.display_name,email:profile.email},earned,available:earned-reserved,reserved,withdrawn:withdrawals.filter(x=>x.status==='paid').reduce((s,x)=>s+x.amount_tzs-x.fee_tzs,0)};
  }
  if(action==='market-admin-author-balance'&&method==='POST'){
    const authorId=uuid(b.userId),operation=uuid(b.operation_id),reason=clean(b.reason,1001);
    const integer=value=>typeof value==='number'||typeof value==='string'&&/^-?\d+$/.test(value)?Number(value):NaN;
    const target=integer(b.target_balance_tzs),expected=integer(b.expected_balance_tzs);
    if(!Number.isSafeInteger(expected)||!Number.isSafeInteger(target)||target<0||target>2000000000||reason.length<8||reason.length>1000)
      throw new HttpError(400,'Weka salio sahihi na sababu yenye herufi 8 hadi 1,000.');
    const result=await supa('/rest/v1/rpc/akili_adjust_author_balance',{method:'POST',
      body:{p_actor:u.id,p_author:authorId,p_expected:expected,p_target:target,p_reason:reason,p_operation:operation}});
    switch(result?.error){
      case 'invalid':throw new HttpError(400,'Marekebisho ya salio si sahihi.');
      case 'forbidden':throw new HttpError(403,'Huna ruhusa ya admin.');
      case 'author':throw new HttpError(404,'Mwandishi anayefanya kazi hajapatikana.');
      case 'stale':throw new HttpError(409,'Salio limebadilika. Funga fomu na ufungue Dhibiti salio tena.');
      case 'reserved':throw new HttpError(409,'Salio jipya haliwezi kuwa chini ya fedha zilizokwishaombwa au kulipwa.');
    }
    if(result?.saved!==true)throw new HttpError(502,'Marekebisho ya salio hayajathibitishwa.');
    return result;
  }
 if(action==='market-admin-data'&&method==='GET'){
   const [books,profiles,orders,withdrawals,tickets,reviews,audits,settings,ledger,invitations,admins,author_links]=await Promise.all([
     rows('ebook_books','select=*&order=created_at.desc'),rows('akili_profiles','select=*&order=created_at.desc&limit=300'),
     rows('ebook_orders','select=id,book_id,customer_name,customer_email,customer_phone,amount_tzs,status,created_at,paid_at,email_sent_at,verification_test&order=created_at.desc&limit=300'),
     rows('akili_withdrawals','select=*&order=created_at.desc&limit=200'),rows('akili_support_tickets','select=*&order=created_at.desc&limit=200'),
     rows('akili_reviews','select=*&order=created_at.desc&limit=200'),rows('akili_audit_logs','select=*&order=created_at.desc&limit=100'),
     one('ebook_site_settings','id=eq.1'),rows('akili_ledger','select=*&order=created_at.desc&limit=1000'),rows('akili_author_invitations','select=id,email,expires_at,accepted_at,email_sent_at,created_at&order=created_at.desc&limit=100'),rows('ebook_admins','select=user_id'),experienceReady().then(ready=>ready?rows('akili_author_links','select=id,label,created_at,expires_at,use_limit,uses,revoked_at&order=created_at.desc&limit=100'):[])]);
   return {books:books.map(x=>({...x,cover_url:assetUrl(x.cover_path)})),profiles:profiles.map(p=>({...p,role:admins.some(a=>a.user_id===p.user_id)?'admin':p.role})),orders,withdrawals,tickets,reviews,audits,settings,ledger,invitations,author_links,experience_ready:await experienceReady(),
     integration:{payouts_enabled:payoutEnabled(),database:true,storage:!!process.env.SUPABASE_SERVICE_ROLE_KEY,snippe:!!process.env.SNIPPE_API_KEY,webhook:!!process.env.SNIPPE_WEBHOOK_SECRET,payments_enabled:process.env.SNIPPE_PAYMENTS_ENABLED==='true',email:!!(process.env.RESEND_API_KEY&&process.env.EMAIL_FROM)}};
 }
 if(action==='market-admin-moderate'&&method==='POST'){
   const book=await one('ebook_books',eq('id',uuid(b.id)));if(!book)throw new HttpError(404,'Kitabu hakipo.');
   if(!['published','changes_requested','rejected','archived','draft'].includes(b.status))throw new HttpError(400,'Uamuzi si sahihi.');
   if(b.status==='published'&&book.status==='published'&&!b.changes)return {saved:true,already_published:true};
   const note=clean(b.note,2000);if(['changes_requested','rejected'].includes(b.status)&&note.length<5)throw new HttpError(400,'Andika sababu ya uamuzi.');
   const changes=b.status==='published'&&b.changes?bookValues(b.changes):{};
   if(changes.slug&&changes.slug!==book.slug){const collision=await one('ebook_books',eq('slug',changes.slug),'id');if(collision&&collision.id!==book.id)throw new HttpError(409,'Kiungo hiki kimetumika. Ongeza neno jingine kwenye kiungo.');}
   const verified=b.status==='published'?await validatePublication({...book,...changes}):null;
   await insert('akili_product_versions',{book_id:book.id,actor_id:u.id,snapshot:book});
   await patch('ebook_books',eq('id',book.id),{...changes,...verified,status:b.status,moderation_note:note,updated_at:new Date().toISOString()});
   await audit(u,'book.'+b.status,book.id,{note});await notify(book.author_id,'Uamuzi kuhusu kitabu chako',book.title+' — '+(note||b.status),'/author/books');try{await emailAuthorBookDecision({...book,...changes,updated_at:new Date().toISOString()},b.status,note);}catch(error){console.error('Author book activity email unavailable',error?.name||'provider_error');}return {saved:true};
 }
 if(action==='market-admin-invite'&&method==='POST'){
   const email=clean(b.email,160).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new HttpError(400,'Email si sahihi.');
   const recent=await rows('akili_author_invitations','select=id&'+eq('email',email)+'&created_at=gte.'+encodeURIComponent(new Date(Date.now()-3600000).toISOString()));
   if(recent.length>=3)throw new HttpError(429,'Mialiko ya email hii tayari imetumwa. Subiri kabla ya kujaribu tena.');
   siteOrigin();
   const token=randomToken();const invite=await insert('akili_author_invitations',{email,token_hash:sha(token),invited_by:u.id});
   let email_sent=false;try{email_sent=await emailInvitation(email,token,invite[0].id);}catch{console.error('Author invitation email not confirmed');}
   await audit(u,'author.invited',invite[0].id,{email,email_sent});return {token,email,email_sent,email_type:emailConfigured()?'invitation':'auth_link',email_configured:invitationEmailConfigured()};
 }
 if(action==='market-admin-sms-data'&&method==='GET'){
   const campaigns=await rows('akili_sms_campaigns','select=*&order=created_at.desc&limit=60');
   const totals=campaigns.length?await rows('akili_sms_delivery_totals','select=*&campaign_id=in.('+campaigns.map(c=>c.id).join(',')+')'):[];
   return {...smsStatus(await smsConfig()),campaigns:campaigns.map(({recipients,fingerprint,...c})=>({...c,recipient_count:recipients.length,delivered:totals.find(t=>t.campaign_id===c.id)?.delivered||0,failed:totals.find(t=>t.campaign_id===c.id)?.failed||0}))};
 }
 if(action==='market-admin-sms-connect'&&method==='POST'){
   const result=await connectSmsApi(u,b);await audit(u,'sms.api_configured',u.id);return result;
 }
 if(action==='market-admin-sms-webhook'&&method==='POST'){
   const result=await connectSmsWebhook(u,b);await audit(u,'sms.webhook_configured',u.id);return result;
 }
 if(action==='market-admin-sms-preview'&&method==='POST')return {...bulkValues(b),configured:await smsConfigured()};
 if(action==='market-admin-sms-account'&&method==='GET')return smsAccount();
 if(action==='market-admin-sms-send'&&method==='POST'){
   const result=await sendBulk(u,b);await audit(u,'sms.submitted',result.campaign.id,{recipients:result.campaign.recipients.length});return {accepted:result.campaign.status==='accepted'};
 }
 if(action==='market-admin-user'&&method==='POST'){
   const id=uuid(b.userId);if(id===u.id||await one('ebook_admins',eq('user_id',id)))throw new HttpError(409,'Huwezi kusitisha akaunti ya admin.');
   if(!['active','restricted'].includes(b.status))throw new HttpError(400,'Hali si sahihi.');
   await patch('akili_profiles',eq('user_id',id),{status:b.status});await audit(u,'user.'+b.status,id);return {saved:true};
 }
 if(action==='market-admin-review'&&method==='POST'){
   if(!['published','rejected'].includes(b.status))throw new HttpError(400,'Uamuzi si sahihi.');await patch('akili_reviews',eq('id',uuid(b.id)),{status:b.status});await audit(u,'review.'+b.status,b.id);return {saved:true};
 }
 if(action==='market-admin-support'&&method==='POST'){
   const reply=clean(b.reply,4000);if(reply.length<3)throw new HttpError(400,'Andika jibu.');
   const ticket=await one('akili_support_tickets',eq('id',uuid(b.id)));if(!ticket)throw new HttpError(404,'Ombi halipo.');
   await patch('akili_support_tickets',eq('id',ticket.id),{reply,status:'resolved',updated_at:new Date().toISOString()});await notify(ticket.user_id,'Msaada umejibu ombi lako',ticket.subject,'/help');await audit(u,'support.replied',ticket.id);return {saved:true};
 }
 if(action==='market-admin-withdrawal'&&method==='POST'){
   if(!['paid','declined'].includes(b.status))throw new HttpError(400,'Uamuzi si sahihi.');
   const reference=clean(b.reference,160),note=clean(b.note,1000);
   if(b.status==='paid'&&reference.length<5)throw new HttpError(400,'Weka reference ya malipo yaliyokamilika.');
   if(b.status==='declined'&&note.length<5)throw new HttpError(400,'Andika sababu.');
   const result=await patch('akili_withdrawals',eq('id',uuid(b.id))+'&status=eq.pending',{status:b.status,reference,note,processed_at:new Date().toISOString()});
   if(!result.length)throw new HttpError(409,'Ombi hili tayari limeshughulikiwa.');await audit(u,'withdrawal.'+b.status,b.id,{reference,note});await notify(result[0].user_id,'Hali ya ombi la kutoa pesa',b.status==='paid'?'Ombi lako limelipwa.':'Ombi lako limekataliwa: '+note,'/withdrawal-request');return {saved:true};
 }
 if(action==='market-admin-settings'&&method==='POST'){
   const v={support_email:clean(b.support_email,160),contact:clean(b.contact,500),about_author:clean(b.about_author,10000),contents:clean(b.contents,10000),published_at:new Date().toISOString()};
   if(!/^#[a-f0-9]{6}$/i.test(b.primary_color)||!/^\S+@\S+\.\S+$/.test(v.support_email))throw new HttpError(400,'Kichwa, rangi au email si sahihi.');
   if(await experienceReady())v.appearance=appearance({design:b.design,mode:b.mode});
   v.primary_color=b.primary_color;await patch('ebook_site_settings','id=eq.1',v);await audit(u,'settings.updated');return {saved:true};
 }
 throw new HttpError(404,'Huduma haijapatikana.');
}
