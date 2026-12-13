# Isolated SQL checks

These checks use pinned PGlite 0.3.15 and synthetic in-memory tables. They do not
connect to Supabase, use customer records, send provider requests or apply any
migration to a hosted database.

```sh
npm ci --prefix tests/database --ignore-scripts --no-audit --no-fund
npm test --prefix tests/database
```

The runner executes the existing payment settlement, withdrawal minimum, admin
author balance and idempotent withdrawal reservation fixtures. A failing or
timed-out fixture fails the command and CI. This is four scoped fixtures, not a
full-schema migration rehearsal or concurrent hosted-database acceptance.

## Fixed System A settlement remains a separate gate

`affiliate-system-a.mjs` requires a reviewed schema-only baseline file for the
existing settlement function and grants. That baseline is not checked in. The
checked-in historical settlement SQL does not match the fingerprint required by
`20261209074500_system_a_fixed_affiliate_settlement.sql`. Do not disable, change
or bypass the guard to make this test pass. This fixture is not represented by
the four passing checks above.

In particular, `payment-settlement.mjs` exercises the historical variable-rate
settlement function with a 10% example. Passing it does not prove that old 0% or
20% attribution snapshots are converted to the fixed System A allocation.

After obtaining the exact reviewed, data-free baseline, the separate command is:

```sh
PGLITE_MODULE=/absolute/path/to/pglite/dist/index.js node tests/database/affiliate-system-a.mjs /absolute/path/to/reviewed-baseline.sql
```

Full migration order, actual Auth/PostgREST/storage behavior, separate-connection
concurrency, rollback/restore and merchant-provider evidence still require their
own validation before release.
