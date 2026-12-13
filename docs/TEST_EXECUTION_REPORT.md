# AKILI STORE — Test execution, Phase 0 / P0

**Historical report below.** For the 13 December 2026 verification of PR #18 baseline `d7261fe`, the local legacy-link patch and the reproducible CI checks, see [current verification review](VERIFICATION_REVIEW_20261213.md). The 140-test result below is not the current suite total.

2026-12-09 EAT, private checkout, Node 24.22.3. No real sessions, outbound provider charges, or customer fixtures.

| Command | Result |
|---|---|
| npm ci --cache /tmp/akili-npm-root --no-audit --no-fund | Passed |
| npm run check, baseline | Passed |
| npm test, baseline | 123 passed, 1 failed, 0 skipped (published book assertion, tests/book-workflow.test.mjs:49) |
| npm run check; npm run build, candidate | Passed |
| npm test, integrated candidate | 140 passed, 0 failed, 0 skipped |
| git diff --check | Passed |
| PGLITE_MODULE=/absolute/path/to/pglite/dist/index.js node tests/database/withdrawal-minimum.mjs | Passed on PGlite 0.3.15, small fixture |
| PGLITE_MODULE=/absolute/path/to/pglite/dist/index.js node tests/database/payment-settlement.mjs | Passed on PGlite 0.3.15, small fixture |

These embedded DB tests supplement, not replace, managed PostgreSQL verification. Node checkout/authorization tests mock network responses. No preview, production smoke beyond homepage/config, real webhook, mobile-layout suite, Safari, load benchmark, Search Console or backup restore was verified. Build artifacts and local dependency trees are not included in the patch.
