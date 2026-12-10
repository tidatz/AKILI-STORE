-- Requires the existing author earnings ledger accounts and withdrawal RPC.
-- Non-sale adjustments must not attach a fictional order to a ledger row.
begin;
do $guard$
begin
  if (select md5(prosrc) from pg_proc where oid=to_regprocedure('public.akili_request_withdrawal(uuid,integer,text)'))
       is distinct from 'b6dde31e576c4d4a44aaff82e03fee48' then
    raise exception 'Unexpected withdrawal function; review the shared wallet lock before applying.';
  end if;
end
$guard$;
alter table public.akili_ledger add constraint akili_ledger_order_or_manual_author_adjustment
  check (order_id is not null or (author_id is not null and affiliate_id is null
    and account in ('author_adjustment','author_reversal')));
alter table public.akili_ledger alter column order_id drop not null;

create function public.akili_adjust_author_balance(
  p_actor uuid, p_author uuid, p_expected bigint, p_target integer, p_reason text, p_operation uuid
) returns jsonb language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  prior public.akili_audit_logs%rowtype;
  earned bigint;
  reserved bigint;
  delta bigint;
  why text := btrim(p_reason);
  result jsonb;
begin
  if p_actor is null or p_author is null or p_operation is null or p_expected is null
     or p_target is null or p_target not between 0 and 2000000000
     or why is null or length(why) not between 8 and 1000 then
    return jsonb_build_object('error','invalid');
  end if;
  if not exists (
    select 1 from public.ebook_admins a join public.akili_profiles p on p.user_id=a.user_id
    where a.user_id=p_actor and p.status='active' and p.deleted_at is null
  ) then
    return jsonb_build_object('error','forbidden');
  end if;

  -- Same advisory key as akili_request_withdrawal, for both author and affiliate withdrawals.
  perform pg_advisory_xact_lock(hashtextextended(p_author::text,1));
  if not exists (
    select 1 from public.akili_profiles p
    where p.user_id=p_author and p.role='author' and p.status='active' and p.deleted_at is null
  ) then
    return jsonb_build_object('error','author');
  end if;
  select * into prior from public.akili_audit_logs where id=p_operation;
  if found then
    if prior.actor_id=p_actor and prior.target_id=p_author::text and prior.action='author.balance_adjusted'
       and prior.details->>'reason'=why and (prior.details->>'new_balance_tzs')=p_target::text
       and (prior.details->>'previous_balance_tzs')=p_expected::text then
      return prior.details->'result';
    end if;
    return jsonb_build_object('error','stale');
  end if;

  select coalesce(sum(case when account='author_reversal' then -amount_tzs::bigint else amount_tzs::bigint end),0)
    into earned from public.akili_ledger
    where author_id=p_author and account in ('author','author_adjustment','author_reversal');
  if earned<>p_expected then return jsonb_build_object('error','stale'); end if;
  select coalesce(sum(amount_tzs),0) into reserved from public.akili_withdrawals
    where user_id=p_author and status in ('pending','paid');
  -- Conservative while the system uses one reserve for both author and affiliate funds.
  if p_target<reserved then return jsonb_build_object('error','reserved'); end if;

  delta := p_target-earned;
  if delta not between -2147483647 and 2147483647 then return jsonb_build_object('error','invalid'); end if;
  result := jsonb_build_object('saved',true,'balance',p_target,'delta',delta,'unchanged',delta=0);
  if delta<>0 then
    insert into public.akili_ledger(order_id,author_id,account,amount_tzs)
      values(null,p_author,case when delta>0 then 'author_adjustment' else 'author_reversal' end,abs(delta)::integer);
    insert into public.akili_notifications(user_id,title,body,href)
      values(p_author,'Salio lako limefanyiwa marekebisho',
        'Mabadiliko: TSh ' || delta || '. Sababu: ' || why,'/sales-analytics');
  end if;
  insert into public.akili_audit_logs(id,actor_id,action,target_id,details)
    values(p_operation,p_actor,'author.balance_adjusted',p_author::text,
      jsonb_build_object('previous_balance_tzs',earned,'new_balance_tzs',p_target,
        'delta_tzs',delta,'reason',why,'result',result));
  return result;
end $$;
revoke all on function public.akili_adjust_author_balance(uuid,uuid,bigint,integer,text,uuid)
  from public,anon,authenticated;
grant execute on function public.akili_adjust_author_balance(uuid,uuid,bigint,integer,text,uuid)
  to service_role;
commit;
