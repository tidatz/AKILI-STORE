# AKILI STORE — Implementation Roadmap

15 Desemba 2026 | Proposed for owner approval. No build, commit, merge, deployment, billing changes or production migrations performed this turn.

## Execution strategy
Keep current repo/hosting. Work on isolated redesign branch, protected preview with separate DB/storage/sandbox payment and synthetic/redacted fixtures. Do not expose private production data. Reconcile prior 117 issues and actual baseline before estimating completion or calendar dates. Use existing allowances only; pause on cost or high-risk changes. No automatic production deployment from branch or main merge.

| Phase | Scope / dependency | Deliverables / gate |
|---|---|---|
| P01 Audit | Current main, routes, components, API, RLS, migrations, Vercel, tests and 117 register | Evidence baseline; gap mapping per 405 decisions; inventory integrations and fees; protected environment plan; owner reviews conflicts/cost |
| P02 Foundation | UI-01–03; P01 | Tokens, typography, components, accessible states, role routes/switcher; visual/permission tests |
| P03 Public | UI-04–08; P02 | Homepage, catalog/cards, detail and author store; legacy URLs and SEO/share regressions |
| P04 Reader | UI-09–12; P02–03 | Secure auth/guest claim, sandbox checkout, library/reader; payment and entitlement tests |
| P05 Author | UI-13–14; P02–04 | Dashboard, versioned editor/upload and preview, approval feedback; storage/permission tests |
| P06 Growth | UI-15,17; P03–05 | First-party events, verified analytics/CRM, campaigns. External providers gated; consent and export tests |
| P07 Finance & Admin | UI-16,18,19; ledger foundation audited P01/P04 | Wallet, commissions, risk/approval workflows, admin operations. Sandbox reconciliation and concurrency tests, no payout activation before eligibility confirmed |
| P08 Mobile & Quality | UI-20 across P02–07 | PWA, performance, accessibility, data recovery and real device evidence |
| P09 Complete acceptance | All above | Full regression and traceability; isolated interactive preview, screenshots, owner review, defect remediation and re-test |
| P10 Production | Separate explicit owner approval after P09 | Backup and proven restore, exact commit/plan, controlled release, post-release smoke, monitor and rollback plan |

## Gate rules
- Phase completion: working code in isolated branch only after authorization, reviewed PR, reproducible tests/evidence; no production main merge until release gate. Planning approval ≠ code/deploy approval.
- Prioritize P0 safety/entitlements/payments/legacy URLs and regressions. Then P1 user journeys, P2 optional enhancements. Scope and priority are proposals, mapped to original 117 register during audit.
- Before external integration: provider capabilities, credential scope, consent, no surprise cost, sandbox tests; distinguish unverified, blocked, deferred, and implemented.
- Owner decisions needed for material UX deviations, financial rules, paid integrations, new features/costs, production release and migrations. Small implementation details within approved spec may proceed only within explicit development authorization.

## Deployment and rollback proposal
1. Take verified backup and record schema/config/release baseline. Rehearse restore in isolated environment. Confirm protected preview uses no live payment keys.
2. Prepare backwards-compatible additive migrations; verify rollback/forward repair with synthetic data. Do not destructive migrate on production without authorization. Test old client compatibility.
3. Owner approves exact release commit, tests, migration plan, outstanding risks and rollback triggers. Disable auto deployment until approval, then controlled rollout as configured.
4. Smoke public links, auth, library rights, read access, author editor and payment status queries (no real transaction without express approval); observe errors, health, ledger consistency.
5. Abort on payment/ledger/permission regression or critical errors; pause risky feature and restore last known good app release; never overwrite newer transaction history or balances. Reconcile divergent events with audit trail; restore data only via approved incident plan.

## Reporting
For each phase: decision IDs covered; implemented vs passed vs blocked; baseline/new test counts and actual results; preview URL if available; changed files; risk/cost; rollback evidence; owner acceptance state. Use readiness evidence not a fabricated %; no dates without baseline. 20/20 means design decisions only.

## Owner approval request
Approve P01 read-only audit and gap mapping before coding. After P01, proceed with isolated implementation only within explicitly approved scope. Production NO-GO now.
