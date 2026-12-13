import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
if(!process.env.PGLITE_MODULE)throw Error('Set PGLITE_MODULE to the local PGlite module.');
const {PGlite}=await import(process.env.PGLITE_MODULE);
const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
const legacy='create or replace function public.akili_request_withdrawal'+(await read('supabase/author_full_earnings.sql')).split('create or replace function public.akili_request_withdrawal')[1].split('revoke all on function public.ebook_apply_payment_event')[0];
const db=new PGlite();
const q=(sql,params)=>db.query(sql,params);
const uuid=n=>'11111111-1111-4111-8111-'+String(n).padStart(12,'0');
const user=uuid(1),affiliate=uuid(2),phone='255712345678';
const call=async(op,{source='author',actor=user,amount=10000,number=phone}={})=>(await q('select akili_reserve_withdrawal_once($1,$2,$3,$4,$5) as id',[actor,uuid(op),amount,number,source])).rows[0].id;
const counts=async()=>(await q('select (select count(*)::int from akili_withdrawals) w,(select count(*)::int from akili_audit_logs) a,(select count(*)::int from akili_withdrawal_request_operations) o')).rows[0];
try{
 await db.exec(`
 create role anon;create role authenticated;create role service_role;
 create table akili_profiles(user_id uuid primary key,status text,role text,deleted_at timestamptz);
 create table akili_affiliates(id uuid,user_id uuid,status text);
 create table ebook_site_settings(id int,withdrawal_min_tzs int,withdrawal_fee_tzs int);
 create table akili_ledger(author_id uuid,affiliate_id uuid,account text,amount_tzs int);
 create table akili_withdrawals(id uuid primary key default gen_random_uuid(),user_id uuid,amount_tzs int,fee_tzs int,phone text,status text default 'pending');
 create table akili_audit_logs(actor_id uuid,action text,target_id text,details jsonb check((details->>'amount_tzs')::int<>12000));
 `);
 await db.exec(legacy+`revoke all on function public.akili_request_withdrawal(uuid,integer,text) from public,anon,authenticated;
 grant execute on function public.akili_request_withdrawal(uuid,integer,text) to service_role;`);
 await db.exec(await read('supabase/migrations/20261208214240_author_withdrawal_minimum.sql'));
 await db.exec(await read('supabase/migrations/20261210153700_idempotent_withdrawal_reservation.sql'));
 const fn='public.akili_reserve_withdrawal_once(uuid,uuid,integer,text,text)';
 for(const role of ['anon','authenticated','service_role']){
  const v=(await q('select has_function_privilege($1,$2,\'EXECUTE\') allowed',[role,fn])).rows[0].allowed;
  assert.equal(v,role==='service_role');
  assert.equal((await q("select has_table_privilege($1,'public.akili_withdrawal_request_operations','SELECT') allowed",[role])).rows[0].allowed,role==='service_role');
 }
 await q("insert into akili_profiles values ($1,'active','author',null),($2,'active','reader',null)",[user,affiliate]);
 await q("insert into akili_affiliates values ($1,$2,'active')",[uuid(3),affiliate]);
 await q("insert into ebook_site_settings values(1,10000,2000)");
 await q("insert into akili_ledger values($1,null,'author',30000),(null,$2,'affiliate',30000)",[user,uuid(3)]);
 const first=await call(10);
 assert.equal(await call(10),first);
 assert.deepEqual(await counts(),{w:1,a:1,o:1});
 await assert.rejects(call(10,{amount:11000}),/does not match original/);
 await assert.rejects(call(10,{number:'255799999999'}),/does not match original/);
 assert.deepEqual((await q('select amount_tzs,fee_tzs,status from akili_withdrawals where id=$1',[first])).rows[0],{amount_tzs:10000,fee_tzs:2000,status:'pending'});
 await assert.rejects(call(11,{amount:12000}),/check constraint/);
 assert.deepEqual(await counts(),{w:1,a:1,o:1});
 const affiliateFirst=await call(10,{actor:affiliate,source:'affiliate'});
 assert.notEqual(affiliateFirst,first);
 assert.equal(await call(10,{actor:affiliate,source:'affiliate'}),affiliateFirst);
 await assert.rejects(call(11,{actor:affiliate}),/Active withdrawal account required/);
 await q("update akili_profiles set status='restricted' where user_id=$1",[affiliate]);
 await assert.rejects(call(10,{actor:affiliate,source:'affiliate'}),/Active withdrawal account required/);
 await assert.rejects(call(25,{amount:25000}),/insufficient balance/);
 await q("update akili_withdrawals set status='declined' where id=$1",[first]);
 assert.equal(await call(10),first);
 assert.deepEqual(await counts(),{w:2,a:2,o:2});
 assert.notEqual(await call(25,{amount:25000}),first);
 assert.deepEqual(await counts(),{w:3,a:3,o:3});
 console.log('Isolated withdrawal reservation: author/affiliate replay, amount/recipient binding, grants, audit rollback and terminal replay passed.');
}finally{await db.close();}
