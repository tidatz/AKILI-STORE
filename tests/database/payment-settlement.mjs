import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
if(!process.env.PGLITE_MODULE) throw Error('Set PGLITE_MODULE to the absolute path of a local PGlite dist/index.js.');
const {PGlite}=await import(process.env.PGLITE_MODULE);
const db=new PGlite();
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const q=(text,params)=>db.query(text,params);
const settle=(n,status,amount=10005,event='event-'+n+'-'+status)=>q('select public.ebook_apply_payment_event($1,$2,$3,$4,$5,$6)',[event,'local-ref-'+n,id(n),status,amount,'TZS']);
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
 const migration=await readFile(new URL('../../supabase/affiliate_gross_sale_commission.sql',import.meta.url),'utf8');
 await db.exec(migration);
 for (let n=1;n<=2;n++){
    await q("insert into ebook_books values ($1,$2,'Synthetic Book')",[id(100+n),id(300+n)]);
    await q("insert into ebook_orders values ($1,$2,$3,10005,'pending',null)",[id(n),id(100+n),id(200+n)]);
    await q("insert into ebook_payments values ($1,$2,$3,10005,'TZS','pending',null)",[id(400+n),'local-ref-'+n,id(n)]);
 }
 await q("insert into akili_order_attributions values ($1,$2,$3,10)",[id(2),id(503),id(504)]);
 await assert.rejects(()=>settle(1,'completed',10004),/Payment mismatch/);
 assert.equal((await q('select count(*)::int n from akili_ledger')).rows[0].n,0);
 await settle(1,'expired');
 await settle(1,'completed');
 await settle(1,'completed');
 await settle(1,'voided',10005,'late-terminal-status');
 await settle(2,'completed');
 await settle(2,'completed',10005,'another-notification-for-same-reference');
 assert.deepEqual((await q('select order_id,account,amount_tzs from akili_ledger order by order_id,account')).rows,
  [{order_id:id(1),account:'author',amount_tzs:10005},{order_id:id(2),account:'affiliate',amount_tzs:1000},{order_id:id(2),account:'author',amount_tzs:9005}]);
 assert.deepEqual((await q('select status from ebook_orders order by id')).rows,[{status:'paid'},{status:'paid'}]);
 assert.equal((await q('select count(*)::int n from akili_entitlements')).rows[0].n,2);
 assert.equal((await q('select count(*)::int n from akili_notifications')).rows[0].n,4);
 console.log('PASS: amount check, expired→completed recovery, out-of-order callback, duplicate settlement, 100% and 90/10 rounding, entitlements');
}finally{await db.close();}
