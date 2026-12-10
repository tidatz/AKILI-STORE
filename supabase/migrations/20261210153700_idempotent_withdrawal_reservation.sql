-- Review only. Depends on the existing, audited reserve function; never sends money.
begin;
do $guard$
declare fn regprocedure := to_regprocedure('public.akili_request_withdrawal(uuid,integer,text)');
begin
  if (select md5(prosrc) from pg_proc where oid=fn) is distinct from 'b6dde31e576c4d4a44aaff82e03fee48'
     or has_function_privilege('anon',fn,'EXECUTE')
     or has_function_privilege('authenticated',fn,'EXECUTE')
     or not has_function_privilege('service_role',fn,'EXECUTE') then
    raise exception 'Unexpected withdrawal reservation baseline or grants';
  end if;
end
$guard$;
create table public.akili_withdrawal_request_operations (
  user_id uuid not null,
  operation_id uuid not null,
  source text not null check (source in ('author','affiliate')),
  withdrawal_id uuid not null unique references public.akili_withdrawals(id) on delete restrict,
  primary key(user_id,operation_id)
);
alter table public.akili_withdrawal_request_operations enable row level security;
revoke all on public.akili_withdrawal_request_operations from public,anon,authenticated;
grant select,insert on public.akili_withdrawal_request_operations to service_role;

create function public.akili_reserve_withdrawal_once(
  p_user_id uuid,p_operation_id uuid,p_amount integer,p_phone text,p_source text
) returns uuid language plpgsql security invoker set search_path=public,pg_temp as $$
declare previous record; reservation uuid;
begin
  if p_user_id is null or p_operation_id is null or p_amount is null or p_amount<=0
     or p_phone is null or p_phone !~ '^255[0-9]{9}$' or p_source is null or p_source not in ('author','affiliate') then
    raise exception 'Invalid withdrawal reservation request' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text,1));
  if not exists (select 1 from public.akili_profiles where user_id=p_user_id and status='active'
                    and deleted_at is null and (p_source='affiliate' or role='author'))
     or (p_source='affiliate' and not exists(select 1 from public.akili_affiliates where user_id=p_user_id and status='active')) then
    raise exception 'Active withdrawal account required' using errcode='42501';
  end if;
  select op.source, w.id, w.amount_tzs, w.phone into previous
    from public.akili_withdrawal_request_operations op
    join public.akili_withdrawals w on w.id=op.withdrawal_id
    where op.user_id=p_user_id and op.operation_id=p_operation_id;
  if found then
    if previous.source is distinct from p_source or previous.amount_tzs is distinct from p_amount
      or previous.phone is distinct from p_phone then
      raise exception 'Withdrawal request does not match original' using errcode='22023';
    end if;
    return previous.id;
  end if;
  reservation := public.akili_request_withdrawal(p_user_id,p_amount,p_phone);
  insert into public.akili_withdrawal_request_operations values (p_user_id,p_operation_id,p_source,reservation);
  insert into public.akili_audit_logs(actor_id,action,target_id,details)
  values(p_user_id,'withdrawal.requested',reservation::text,jsonb_build_object('source',p_source,'amount_tzs',p_amount));
  return reservation;
end $$;
revoke all on function public.akili_reserve_withdrawal_once(uuid,uuid,integer,text,text) from public,anon,authenticated;
grant execute on function public.akili_reserve_withdrawal_once(uuid,uuid,integer,text,text) to service_role;
commit;
