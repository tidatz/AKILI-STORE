import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const baselineFile=process.argv[2];
if (!baselineFile) throw Error('Pass a local schema-only snapshot of the settlement function and its grants.');
if(!process.env.PGLITE_MODULE) throw Error('Set PGLITE_MODULE to the absolute path of a local PGlite dist/index.js.');
const {PGlite}=await import(process.env.PGLITE_MODULE);
const db=new PGlite();
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const q=(text,params)=>db.query(text,params);
const settle=(n,status,amount=20000,event='event-'+n+'-'+status)=>q('select public.ebook_apply_payment_event($1,$2,$3,$4,$5,$6)',[event,'local-ref-'+n,id(n),status,amount,'TZS']);
try {
 await db.exec(`
 create role anon; create role authenticated; create role service_role;
 create table akili_affiliate_campaigns(commission_percent_of_platform numeric);
 create table akili_affiliate_product_rules(commission_percent_of_platform numeric);
 create table akili_affiliate_clicks(commission_percent_of_platform numeric);
 create table ebook_payments(id uuid primary key, provider_reference text,order_id uuid,amount_tzs int,currency text,status text,updated_at timestamptz);
 create table ebook_orders(id uuid primary key,book_id uuid,user_id uuid,amount_tzs int,status text,paid_at timestamptz);
 create table ebook_webhook_events(event_id text primary key,provider_reference text);
 create table ebook_books(id uuid primary key,author_id uuid,title text);
 create table akili_order_attributions(order_id uuid primary key,affiliate_id uuid,campaign_id uuid,commission_percent_of_platform numeric);
 create table akili_ledger(order_id uuid,author_id uuid,affiliate_id uuid,campaign_id uuid,account text,amount_tzs int,commission_percent_of_platform numeric,unique(order_id,account));
 create table akili_entitlements(user_id uuid,book_id uuid,order_id uuid,unique(user_id,book_id));
 create table akili_notifications(user_id uuid,title text,body text,href text);
 `);
 await db.exec(await readFile(baselineFile,'utf8'));
 const migration=await readFile(new URL('../../supabase/migrations/20261209074500_system_a_fixed_affiliate_settlement.sql',import.meta.url),'utf8');
 for (let n=1;n<=7;n++){
   await q("insert into ebook_books values ($1,$2,'Synthetic Book')",[id(100+n),id(300+n)]);
   await q("insert into ebook_orders values ($1,$2,$3,20000,'pending',null)",[id(n),id(100+n),id(200+n)]);
   await q("insert into ebook_payments values ($1,$2,$3,20000,'TZS','pending',null)",[id(400+n),'local-ref-'+n,id(n)]);
 }
 for(const [n,rate] of [[2,0],[3,10],[4,20],[5,20],[6,20],[7,20]]) {
   await q("insert into akili_order_attributions values ($1,$2,$3,$4)",[id(n),id(503),id(504),rate]);
 }
 await settle(5,'completed'); // simulated historic order with a 20% rate before migration
 const ledger=async n=>(await q('select account, amount_tzs from akili_ledger where order_id=$1 order by account',[id(n)])).rows;
 const historic=await ledger(5);
 assert.deepEqual(historic,[{account:'affiliate',amount_tzs:4000},{account:'author',amount_tzs:16000}]);
 if(!process.env.BEFORE_FIX){
   await db.exec(migration);
   await db.exec(migration); // approved revision is idempotent
 }
 assert.deepEqual(await ledger(5),historic);
 await assert.rejects(()=>settle(6,'completed',19999),/Payment mismatch/);
 await settle(6,'failed'); await settle(7,'expired');
 assert.deepEqual(await ledger(6),[]); assert.deepEqual(await ledger(7),[]);
 for (let n=1;n<=4;n++){
   await settle(n,'completed');
   await settle(n,'completed',20000,'repeated-confirmation-'+n);
   await settle(n,'voided',20000,'late-terminal-'+n);
   assert.deepEqual(await ledger(n),n===1?[{account:'author',amount_tzs:20000}]:[{account:'affiliate',amount_tzs:2000},{account:'author',amount_tzs:18000}], 'System A for synthetic order '+n);
 }
 await settle(5,'completed',20000,'historic-retry');
 assert.deepEqual(await ledger(5),historic);
 const f="public.ebook_apply_payment_event(text,text,uuid,text,integer,text)";
 const rights=(await q("select has_function_privilege('anon',$1,'execute') as anon,has_function_privilege('authenticated',$1,'execute') as reader,has_function_privilege('service_role',$1,'execute') as server",[f])).rows[0];
 assert.deepEqual(rights,{anon:false,reader:false,server:true});
 assert.equal((await q('select count(*)::int n from akili_entitlements')).rows[0].n,5);
 console.log('PASS: fixed System A for stale 0%, 10%, 20%; unattributed 100%; historical entries unchanged; pending/failed do not credit; no duplicate; grants preserved');
} finally {await db.close();}
