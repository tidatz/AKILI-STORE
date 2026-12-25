-- Additive candidate for author-only admin-approved pilot. Review and backup before applying.
begin;
-- Existing public.akili_withdrawals is the source of reserved amount/fee/phone.
create table public.akili_payout_attempts (
 withdrawal_id uuid primary key references public.akili_withdrawals(id),
 idempotency_key text not null unique check(length(idempotency_key) between 1 and 30),
 amount_tzs integer not null check(amount_tzs>0),
 recipient_phone text not null check(recipient_phone ~ '^255[0-9]{9}$'),
 quoted_fee_tzs integer not null check(quoted_fee_tzs>=0),
 approved_by uuid not null,
 pilot_cutover timestamptz not null,
 recipient_name text not null check(length(trim(recipient_name)) between 2 and 120),
 provider_reference text unique,
 state text not null default 'claimed' check(state in ('claimed','submitted','uncertain','review','verified_paid','reversed_review')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.akili_payout_attempts enable row level security;
revoke all on public.akili_payout_attempts from public,anon,authenticated;
grant select,insert,update on public.akili_payout_attempts to service_role;

-- The caller has already authenticated and verified recipient identity, policy,
-- provider fee, scope, merchant funds and approval. No provider action in SQL.
-- A returning false result means do not dispatch again, even after a timeout.
create function public.akili_claim_payout_once(p_withdrawal_id uuid,p_key text,p_amount integer,p_phone text,p_fee integer,p_actor_id uuid,p_name text,p_cutover timestamptz)
returns boolean language plpgsql set search_path to 'public','pg_temp' as $$
declare w record; a record; earned bigint; reserved bigint; payer uuid;
begin
 if not exists(select 1 from public.ebook_admins where user_id=p_actor_id) or not exists(select 1 from public.akili_profiles where user_id=p_actor_id and status='active' and deleted_at is null) or p_name is null or length(trim(p_name)) not between 2 and 120 then raise exception 'Active admin and verified destination required' using errcode='42501'; end if;
 select user_id into payer from public.akili_withdrawals where id=p_withdrawal_id;
 if payer is null then raise exception 'Withdrawal not found'; end if;
 perform pg_advisory_xact_lock(hashtextextended(payer::text,1));
 select * into w from public.akili_withdrawals where id=p_withdrawal_id for update;
 if not exists(select 1 from public.akili_profiles where user_id=w.user_id and role='author' and status='active' and deleted_at is null) or not exists(select 1 from public.akili_withdrawal_request_operations where withdrawal_id=w.id and user_id=w.user_id and source='author') or w.amount_tzs<10000 or w.fee_tzs<>2000 or p_cutover is null or w.created_at<p_cutover then raise exception 'Only active author pilot withdrawals allowed' using errcode='42501'; end if;
 select coalesce(sum(case when account='author_reversal' then -amount_tzs else amount_tzs end),0) into earned from public.akili_ledger where author_id=w.user_id and account in ('author','author_adjustment','author_reversal');
 select coalesce(sum(amount_tzs),0) into reserved from public.akili_withdrawals where user_id=w.user_id and status in ('pending','paid');
 if earned<reserved then raise exception 'Author reserve is not covered'; end if;
 if not found or w.status<>'pending' or p_amount is distinct from w.amount_tzs-w.fee_tzs or p_phone is distinct from w.phone or p_fee is null or p_fee<0 or p_fee>w.fee_tzs or p_key is null or length(p_key) not between 1 and 30 then
  raise exception 'Invalid payout claim' using errcode='22023';
 end if;
 select * into a from public.akili_payout_attempts where withdrawal_id=p_withdrawal_id;
 if found then
  if (a.idempotency_key,a.amount_tzs,a.recipient_phone,a.quoted_fee_tzs,a.recipient_name,a.pilot_cutover) is distinct from (p_key,p_amount,p_phone,p_fee,trim(p_name),p_cutover) then raise exception 'Payout claim changed' using errcode='22023'; end if;
  return false;
 end if;
 insert into public.akili_payout_attempts(withdrawal_id,idempotency_key,amount_tzs,recipient_phone,quoted_fee_tzs,approved_by,recipient_name,pilot_cutover) values(p_withdrawal_id,p_key,p_amount,p_phone,p_fee,p_actor_id,trim(p_name),p_cutover);
 insert into public.akili_audit_logs(actor_id,action,target_id,details) values(p_actor_id,'payout.claimed',p_withdrawal_id::text,jsonb_build_object('net_tzs',p_amount,'provider_fee_tzs',p_fee));
 return true;
end; $$;
revoke all on function public.akili_claim_payout_once(uuid,text,integer,text,integer,uuid,text,timestamptz) from public,anon,authenticated;
grant execute on function public.akili_claim_payout_once(uuid,text,integer,text,integer,uuid,text,timestamptz) to service_role;

-- Provider acknowledgement, not proof of settlement. A reference cannot be
-- overwritten or assigned to a second attempt. Review requires reconciliation.
create function public.akili_bind_payout_reference(p_withdrawal_id uuid,p_reference text)
returns boolean language plpgsql set search_path to 'public','pg_temp' as $$
declare a record;
begin
 select * into a from public.akili_payout_attempts where withdrawal_id=p_withdrawal_id for update;
 if not found or p_reference is null or length(trim(p_reference))=0 or length(p_reference)>200 then raise exception 'Invalid provider reference'; end if;
 if a.provider_reference is not null then
  if a.provider_reference is distinct from p_reference then raise exception 'Provider reference changed'; end if;
  return false;
 end if;
 if a.state not in ('claimed','uncertain','review') then raise exception 'Invalid payout attempt state'; end if;
 update public.akili_payout_attempts set provider_reference=p_reference,state='submitted',updated_at=now() where withdrawal_id=p_withdrawal_id;
 return true;
end; $$;
revoke all on function public.akili_bind_payout_reference(uuid,text) from public,anon,authenticated;
grant execute on function public.akili_bind_payout_reference(uuid,text) to service_role;

-- Call only after authenticated provider status lookup proves `completed`,
-- not on raw webhook or create acknowledgement. Atomic local finalization.
create function public.akili_finalize_verified_payout(p_withdrawal_id uuid,p_reference text,p_amount integer,p_phone text,p_currency text)
returns boolean language plpgsql set search_path to 'public','pg_temp' as $$
declare w record; a record;
begin
 select * into w from public.akili_withdrawals where id=p_withdrawal_id for update;
 if not found then raise exception 'Withdrawal not found'; end if;
 select * into a from public.akili_payout_attempts where withdrawal_id=p_withdrawal_id for update;
 if not found or a.provider_reference is null or a.provider_reference is distinct from p_reference or a.amount_tzs is distinct from p_amount or a.recipient_phone is distinct from p_phone or p_currency is distinct from 'TZS' or p_amount is distinct from w.amount_tzs-w.fee_tzs or p_phone is distinct from w.phone then raise exception 'Payout evidence mismatch'; end if;
 if a.state='verified_paid' and w.status='paid' and w.reference=p_reference then return false; end if;
 if a.state<>'submitted' or w.status<>'pending' then raise exception 'Manual or prior settlement conflict'; end if;
 update public.akili_payout_attempts set state='verified_paid',updated_at=now() where withdrawal_id=p_withdrawal_id;
 update public.akili_withdrawals set status='paid',reference=p_reference,processed_at=now() where id=p_withdrawal_id;
 insert into public.akili_audit_logs(actor_id,action,target_id,details) values(null,'payout.verified_paid',p_withdrawal_id::text,jsonb_build_object('provider_reference',p_reference,'net_tzs',p_amount));
 insert into public.akili_notifications(user_id,title,body,href) values(w.user_id,'Malipo ya withdrawal yamethibitishwa','Snippe imethibitisha malipo ya ombi lako.','/withdrawal-request');
 return true;
end; $$;
revoke all on function public.akili_finalize_verified_payout(uuid,text,integer,text,text) from public,anon,authenticated;
grant execute on function public.akili_finalize_verified_payout(uuid,text,integer,text,text) to service_role;

-- Prevent legacy manual admin status patch from racing an automated claim.
create function public.akili_guard_claimed_withdrawal() returns trigger
language plpgsql set search_path to 'public','pg_temp' as $$
declare a record;
begin
 select * into a from public.akili_payout_attempts where withdrawal_id=old.id;
 if not found then return new; end if;
 if (new.id,new.user_id,new.amount_tzs,new.fee_tzs,new.phone) is distinct from (old.id,old.user_id,old.amount_tzs,old.fee_tzs,old.phone) then raise exception 'Claimed withdrawal terms immutable'; end if;
 if (new.status,new.reference,new.processed_at) is distinct from (old.status,old.reference,old.processed_at) then
   if a.state<>'verified_paid' or old.status<>'pending' or new.status<>'paid' or new.reference is distinct from a.provider_reference or new.processed_at is null then
      raise exception 'Claimed withdrawal requires provider reconciliation';
   end if;
 end if;
 return new;
end; $$;
revoke all on function public.akili_guard_claimed_withdrawal() from public,anon,authenticated;
create trigger akili_guard_claimed_withdrawal_update before update on public.akili_withdrawals for each row execute function public.akili_guard_claimed_withdrawal();

-- An ambiguous/failed provider call never releases the reserved balance; a
-- verified operator reconciliation is required before another dispatch.
create function public.akili_hold_payout_attempt(p_withdrawal_id uuid,p_state text)
returns boolean language plpgsql set search_path to 'public','pg_temp' as $$
declare a record;
begin
 if p_state is null or p_state not in ('uncertain','review') then raise exception 'Invalid hold state'; end if;
 select * into a from public.akili_payout_attempts where withdrawal_id=p_withdrawal_id for update;
 if not found then raise exception 'Attempt not found'; end if;
 if a.state in ('verified_paid','reversed_review') then return false; end if;
 if a.state=p_state then return false; end if;
 update public.akili_payout_attempts set state=p_state,updated_at=now() where withdrawal_id=p_withdrawal_id;
 return true;
end; $$;
revoke all on function public.akili_hold_payout_attempt(uuid,text) from public,anon,authenticated;
grant execute on function public.akili_hold_payout_attempt(uuid,text) to service_role;

-- A verified reversal after completion stays reserved for accounting review.
-- Never reopen/redispatch or alter the paid ledger automatically.
create function public.akili_record_payout_reversal(p_withdrawal_id uuid,p_reference text)
returns boolean language plpgsql set search_path to 'public','pg_temp' as $$
declare a record;
begin
 select * into a from public.akili_payout_attempts where withdrawal_id=p_withdrawal_id for update;
 if not found or a.provider_reference is distinct from p_reference or p_reference is null then raise exception 'Payout reference mismatch'; end if;
 if a.state='reversed_review' then return false; end if;
 if a.state<>'verified_paid' then raise exception 'Not a previously verified payout'; end if;
 update public.akili_payout_attempts set state='reversed_review',updated_at=now() where withdrawal_id=p_withdrawal_id;
 insert into public.akili_audit_logs(actor_id,action,target_id,details) values(null,'payout.reversal_review',p_withdrawal_id::text,jsonb_build_object('provider_reference',p_reference));
 return true;
end; $$;
revoke all on function public.akili_record_payout_reversal(uuid,text) from public,anon,authenticated;
grant execute on function public.akili_record_payout_reversal(uuid,text) to service_role;
commit;
