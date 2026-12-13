# Isolated SQL checks

These checks use pinned PGlite 0.3.15 and synthetic in-memory tables. They do not
connect to Supabase, use customer records, send provider requests or apply any
migration to a hosted database.

```sh
npm ci --prefix tests/database --ignore-scripts --no-audit --no-fund
npm test --prefix tests/database
```

The CI runner executes four existing fixtures: historical payment settlement,
withdrawal minimum, admin author balance and idempotent withdrawal reservation.
A failure or timeout fails the command and CI. These are scoped fixtures, not a
full-schema migration rehearsal or concurrent hosted-database acceptance.

## Fixed System A settlement is verified separately

`affiliate-system-a.mjs` requires a reviewed schema-only baseline file for the
existing settlement function and its grants. On 13 December 2026, the exact
baseline was obtained through a read-only inspection of the database identified
by AKILI STORE public configuration. Its fingerprint matched the guarded
migration and the separate fixed-System-A fixture passed locally.

That database definition is kept outside this public repository. Automated
approval review rejected exporting it to GitHub as private internal database
content. Do not repackage or indirectly publish it. The four public CI checks do
not include the private-baseline check, and their success alone does not prove
fixed System A. The historical settlement fixture tests a 10% example of the
older variable-rate implementation, not old 0%/20% attribution snapshots.

An operator with authorized access to a reviewed private baseline can run:

```sh
PGLITE_MODULE=/absolute/path/to/pglite/dist/index.js node tests/database/affiliate-system-a.mjs /absolute/path/to/reviewed-baseline.sql
```

No migration guard was bypassed or weakened. Full migration order, actual
Auth/PostgREST/storage behavior, separate-connection concurrency, rollback/restore
and merchant-provider evidence still require their own validation before release.
