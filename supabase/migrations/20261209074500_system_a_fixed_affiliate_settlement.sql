-- Policy applies only to newly finalized payments. No ledger or attribution data is rewritten.
begin;
do $guard$
declare
  fn regprocedure := to_regprocedure('public.ebook_apply_payment_event(text,text,uuid,text,integer,text)');
  current_hash text;
  definition text;
begin
  select md5(prosrc), pg_get_functiondef(oid) into current_hash, definition from pg_proc where oid=fn;
  if current_hash is null
     or has_function_privilege('anon',fn,'EXECUTE')
     or has_function_privilege('authenticated',fn,'EXECUTE')
     or not has_function_privilege('service_role',fn,'EXECUTE') then
    raise exception 'Unexpected settlement function or permissions. Review before applying.';
  end if;
  if current_hash = '9252e6eb0f2f3f889f6f99c0a95692b8' then return; end if;
  if current_hash is distinct from '8c8a1210e1d6e28252807f9b5fb9c899' then
    raise exception 'Unexpected settlement function baseline. Review before applying.';
  end if;
  execute replace(definition,
    'rate := greatest(0,least(100,coalesce(attribution.commission_percent_of_platform,10)));',
    'rate := 10;');
  if (select md5(prosrc) from pg_proc where oid=fn) is distinct from '9252e6eb0f2f3f889f6f99c0a95692b8' then
    raise exception 'Fixed affiliate settlement policy verification failed.';
  end if;
end
$guard$;
commit;
