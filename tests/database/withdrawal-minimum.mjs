import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
// Supply a local PGlite installation; no network or real credentials are used by this test.
if(!process.env.PGLITE_MODULE) throw Error('Set PGLITE_MODULE to the absolute path of a local PGlite dist/index.js.');
const {PGlite}=await import(process.env.PGLITE_MODULE);
const read=(path)=>readFile(new URL('../../'+path,import.meta.url),'utf8');
const migration=await read('supabase/migrations/20261208214240_author_withdrawal_minimum.sql');
const old=(await read('supabase/author_full_earnings.sql')).split('create or replace function public.akili_request_withdrawal')[1].split('revoke all on function public.ebook_apply_payment_event')[0];
const sqlOld='create or replace function public.akili_request_withdrawal'+old;
const db=new PGlite();
const author='11111111-1111-4111-8111-111111111111';
const affiliateUser='22222222-2222-4222-8222-222222222222';
const affiliate='33333333-3333-4333-8333-333333333333';
const sql=(q,params)=>db.query(q,params);
const pull=(user,amount)=>sql('select public.akili_request_withdrawal($1,$2,$3)',[user,amount,'255712345678']);
try{
 await db.exec(`
 create role anon; create role authenticated; create role service_role;
 create table akili_profiles(user_id uuid primary key, status text, role text);
 create table akili_affiliates(id uuid, user_id uuid, status text);
 create table ebook_site_settings(id int,withdrawal_min_tzs int,withdrawal_fee_tzs int);
 create table akili_ledger(author_id uuid, affiliate_id uuid, account text, amount_tzs int);
 create table akili_withdrawals(id uuid default gen_random_uuid(),user_id uuid,amount_tzs int,fee_tzs int,phone text,status text default 'pending');
 `);
 await db.exec(sqlOld+`revoke all on function public.akili_request_withdrawal(uuid,integer,text) from public,anon,authenticated;
 grant execute on function public.akili_request_withdrawal(uuid,integer,text) to service_role;`);
 await sql("insert into akili_profiles values ($1,'active','author'),($2,'active','reader')",[author,affiliateUser]);
 await sql("insert into akili_affiliates values ($1,$2,'active')",[affiliate,affiliateUser]);
 await sql("insert into akili_ledger values ($1,null,'author',19000),(null,$2,'affiliate',25000)",[author,affiliate]);
 await db.exec('insert into ebook_site_settings values(1,7000,1500)');
 await db.exec(migration);await db.exec(migration);
 await assert.rejects(()=>pull(author,9999),/Invalid withdrawal/);
 await pull(author,10000);
 await assert.rejects(()=>pull(author,10000),/Invalid withdrawal/);
 await pull(affiliateUser,7000);
 assert.deepEqual((await sql('select amount_tzs,fee_tzs,amount_tzs-fee_tzs net from akili_withdrawals order by amount_tzs')).rows,
    [{amount_tzs:7000,fee_tzs:1500,net:5500},{amount_tzs:10000,fee_tzs:2000,net:8000}]);
 assert.deepEqual((await sql("select has_function_privilege('anon','public.akili_request_withdrawal(uuid,integer,text)','execute') anon, has_function_privilege('authenticated','public.akili_request_withdrawal(uuid,integer,text)','execute') authenticated, has_function_privilege('service_role','public.akili_request_withdrawal(uuid,integer,text)','execute') service")).rows,
    [{anon:false,authenticated:false,service:true}]);
 await db.exec(sqlOld.replace('minimum := 2001;', 'minimum := 9001;'));
 await assert.rejects(()=>db.exec(migration),/Unexpected withdrawal function baseline/);
 await db.exec('rollback');
 assert.equal((await sql("select position('minimum := 9001;' in prosrc)>0 unchanged from pg_proc where oid=to_regprocedure('public.akili_request_withdrawal(uuid,integer,text)')")).rows[0].unchanged,true);
 console.log('PASS: safe repeat, threshold, fee, reservation, affiliate policy, grants, drift rejection');
}finally{await db.close();}
