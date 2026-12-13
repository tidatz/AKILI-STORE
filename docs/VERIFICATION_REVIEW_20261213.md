# AKILI STORE — verification and local correction review

Date: **13 December 2026, Africa/Dar es Salaam**.

## Follow-up after owner release instruction

The initial missing-System-A-baseline blocker recorded below was resolved by a
read-only lookup of the database identified by AKILI STORE public configuration.
The retrieved function body matches `8c8a1210e1d6e28252807f9b5fb9c899` and its grants
are server-only. The fifth SQL check passed locally. Automated approval review
rejected publishing that private database definition to the public repository;
it is kept outside the repository and public CI still runs four fixtures. The
missing-baseline statements below describe the original review snapshot.
No hosted migration was applied. Hosting access and full integration acceptance
remain unresolved; see the PR discussion for exact published commit and CI status.

## Decision

**Local correction package: ready for repository review. Production: NO-GO.**

The review resumed the existing AKILI STORE work. It did not start a replacement
project or reinterpret passing tests as completion of the 117 requirements.
At the time this package was prepared, the candidate was local and had not been
pushed, merged, deployed or applied to a hosted database. The owner subsequently
authorized completing and taking AKILI STORE live on 13 December 2026. Repository
publication and release preparation may proceed under that instruction; actual
verification gates below still apply. No real payment, payout, SMS or email was
initiated during the isolated review.

## Exact baseline and current GitHub evidence

- Repository: [tidatz/AKILI-STORE](https://github.com/tidatz/AKILI-STORE).
- Existing [Draft PR #18](https://github.com/tidatz/AKILI-STORE/pull/18) remains
  open and unmerged on `review/abos-p0-20261209`.
- Baseline commit: `d7261fe2a1620780faefda61f9deea73d976b544`.
- Existing [GitHub Actions run 48969597980](https://github.com/tidatz/AKILI-STORE/actions/runs/48969597980)
  reports success for that exact baseline. The local baseline suite independently
  passed 201 tests, with zero failures or skips.
- The workflow in that baseline runs installation, syntax checks and the Node
  suite. It does not run the build or the separate SQL scripts.
- The tracked Vercel configuration disables automatic deployment for the review
  branch. No hosting configuration was changed.

## Concrete defect corrected locally

**P1: legacy author links can resolve an incomplete candidate list.**

The previous legacy resolver requested 250 rows and treated a smaller response
as the end of the data. In a synthetic server configuration capped at 100 rows,
authors with the same name at positions 1 and 101 were not both seen. The old
link could redirect to the first author. The same problem affected book-credit
aliases. The actual hosted row limit and production impact were not inspected.

The correction advances by the actual number of returned rows and requires an
empty page before considering the scan complete. It retains a 2,000-row limit,
adds a 64-request limit per table and rejects incomplete or oversized results
with 503. A confirmed duplicate remains 409. Explicit UUID routes continue to
resolve the exact author and published books.

Four added regressions cover profile and book-credit duplicates beyond a
smaller server cap, the exact 2,000-row/overflow boundary and bounded work for a
one-row server cap. Against unchanged baseline code they produced four failures;
after the correction all fourteen author-storefront tests passed. These are
in-process synthetic checks, not hosted browser acceptance.

## CI and evidence corrections in the local package

1. Add the existing release build to CI.
2. Install pinned PGlite 0.3.15 from a dedicated test-only package/lockfile and
   run the four existing reproducible SQL fixtures. Application dependencies
   remain unchanged. A failed or timed-out fixture fails the runner.
3. Restrict the GitHub workflow token to read access to repository contents.
4. Mark the 9 December test/readiness reports as historical and update the
   limitations and register to reference the verified baseline. The previous
   statement that no candidate existed on GitHub is no longer current.

The proposed workflow has been exercised locally step by step, including a
clean install of the pinned SQL tooling. It has not run on GitHub because the
local package has not been pushed.

## Verification results

Runtime: **Node 24.24.0**, **PGlite 0.3.15**.

| Check | Result | Boundary |
|---|---|---|
| Baseline Node suite | 201 passed, 0 failed, 0 skipped | Existing candidate at exact commit |
| New regressions against baseline source | 10 passed, 4 failed | Reproduced the smaller-page and bounded-scan defects |
| Candidate author-storefront suite | 14 passed, 0 failed | Four new cases plus existing routing/security checks |
| Complete candidate Node suite | 205 passed, 0 failed, 0 skipped | Synthetic/mocked integrations remain synthetic |
| Candidate `npm run check` | PASS | Configured source syntax checks |
| Candidate `npm run build` | PASS | Reader assets, brand icons and deployment output built |
| Workflow YAML | Parsed | Existing PR trigger and read-only token permissions retained |
| `payment-settlement.mjs` | PASS | Historical settlement, amount checks, replay and entitlements |
| `withdrawal-minimum.mjs` | PASS | Author minimum/fee, reservations, grants and drift guard |
| `admin-author-balance.mjs` | PASS | Admin rights, stale/replayed adjustment and atomic rollback |
| `withdrawal-reservation.mjs` | PASS | Same-operation author/affiliate replay and audit rollback |
| Guarded fixed-System-A fixture | BLOCKED | Required reviewed baseline is not retained in the repository |

The four SQL fixtures create separate small in-memory schemas. They do not
exercise the full migration chain, separate database connections, live Supabase
Auth/PostgREST/storage or any provider. The historical payment-settlement test
uses a 10% example of the older variable-rate function; it does not establish
the fixed-System-A behavior for previous 0%/20% snapshots.

## Specific remaining financial verification blocker

`tests/database/affiliate-system-a.mjs` requires a schema-only snapshot of the
existing settlement function and its grants. A bounded search of retained local
and saved artifacts did not find that definition. The old System A patch contains
the guard and test, but not the required baseline.

The checked-in historical function has body MD5
`6551e31d22967edb3b799329fc501da7`; the migration expects
`8c8a1210e1d6e28252807f9b5fb9c899`. A local attempt using the tracked historical SQL
was correctly rejected with `Unexpected settlement function baseline. Review
before applying.` No guard was changed or bypassed. This reproducibility gap
does not establish that the historical test against an external snapshot was
incorrect.

Next evidence needed: a reviewed, data-free baseline definition and grants,
followed by repeatable fixed-System-A tests and a full isolated migration
rehearsal. Do not apply the production migration to discover the baseline.

## Acceptance gates still open

| Gate | Required evidence |
|---|---|
| Author/reader access | Real isolated signup, email verification, invite redemption, role changes and private object access |
| Checkout to reading | Authoritative provider event, exactly-once ledger allocation and confirmed access to the purchased book |
| Financial migration | Reviewed baseline, complete ordered rehearsal, actual grants and recovery evidence |
| Withdrawals | Authorized provider capability, complete payout lifecycle, timeout/reconciliation and concurrent reservation evidence |
| Hosted preview | Exact candidate commit on isolated data and test-only credentials, with mobile/browser acceptance |
| Product policies | Existing-buyer edition choice and affiliate withdrawal policy remain undecided in the current register |
| Release | Separate approved migration/merge/production procedure and read-only post-release verification |

The scoped code review found no new reproducible P0 in explicit author-ID
resolution, ownership checks before uploads, paid-order entitlement binding or
public DTO privacy. This is not a comprehensive security sign-off.

## Review and application

The Phase 02 instruction of 10 December required separate approval before
repository, database or hosting changes, so this review package was first
prepared locally. On 13 December the owner instructed completion and a live
release. That later instruction authorizes proceeding with repository updates
and release preparation. Any remaining access or verification blocker must be
reported accurately rather than represented as successful deployment.

The patch is based on the full baseline SHA above. Before an authorized GitHub
update, re-read PR #18 head. If it changed, review and rebase the patch; do not
force-push or overwrite newer work. Retain the review branch's automatic-deploy
exclusion. After an authorized push, verify the exact resulting commit's CI.

Recommended next approval scope: update existing review branch/PR #18 with this
reviewed patch and run existing GitHub CI only, without merge, deployment,
database migration, live payment/payout or new service costs.
