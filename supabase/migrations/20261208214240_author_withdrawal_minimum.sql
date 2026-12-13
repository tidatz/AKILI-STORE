-- Forward-only policy correction. Verify the expected function in this target before running.
-- Preserve the existing reservation, ledger accounting, and fee-included semantics.
begin;
do $guard$
declare
  fn regprocedure := to_regprocedure('public.akili_request_withdrawal(uuid,integer,text)');
  current_hash text;
  definition text;
begin
  select md5(prosrc), pg_get_functiondef(oid)
    into current_hash, definition from pg_proc where oid = fn;
  if current_hash = 'b6dde31e576c4d4a44aaff82e03fee48' then return; end if;
  if current_hash is distinct from '63aeb247248befb8360038abcfe24b24' then
    raise exception 'Unexpected withdrawal function baseline. Review this environment before applying.';
  end if;
  if has_function_privilege('anon',fn,'EXECUTE')
     or has_function_privilege('authenticated',fn,'EXECUTE') then
    raise exception 'Unexpected withdrawal function grants. Review before applying.';
  end if;
  execute replace(definition,'minimum := 2001;','minimum := 10000;');
  if (select md5(prosrc) from pg_proc where oid=fn) is distinct from 'b6dde31e576c4d4a44aaff82e03fee48' then
    raise exception 'Withdrawal policy verification failed; rolled back.';
  end if;
end
$guard$;
commit;
