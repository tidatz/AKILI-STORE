# AKILI STORE — Master Completion Register

Scope: original IDs 1–117 (**57 P0 / 48 P1 / 12 P2**). GitHub review baseline rechecked 13 December 2026: Draft PR #18 head `d7261fe`; production storefront reference: `98bad5c` (historical public inspection, not revalidated by this local review). The separate local patch and exact verification scope are in [the current review](VERIFICATION_REVIEW_20261213.md). `TESTED` means the scoped change or check passed in an isolated fixture or on the exact public surface explicitly named. It does not mean the whole requirement is closed. `NOT STARTED` means there is no evidence recorded in this register, not proof the feature is missing. A passing CI run is not a 117-item sign-off.

## Reader Storefront

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 1 | Author Storefront | P0 | TESTED | Canonical ID routing and SSR • storefront suite |
| 2 | Author ID katika viungo | P0 | TESTED | Links use stable author UUID • storefront suite |
| 3 | Viungo vya zamani vya waandishi | P1 | INVESTIGATING | Unambiguous old links redirect; ambiguous Dr Swabur legacy slug fails closed. Local 13 December patch detects duplicate profile/book-credit matches beyond a smaller server page cap and bounds row/request work. Canonical ID route works. Historical alias mapping and hosted behavior remain open. |
| 4 | Vitabu vya mwandishi husika pekee | P0 | TESTED | Published books bound to exact author • storefront suite |
| 5 | Preview za vitabu | P1 | TESTED | Book-workflow fixture covers PDF sample access; hosted reading and on-device behavior remain open. |
| 6 | Search, categories, filters na sorting | P1 | TESTED | Catalog search normalizes accents and whitespace; category and price/title sorting tested against local UI fixture. Full catalog pagination and hosted device acceptance still open. |
| 7 | Carousel ya vitabu | P2 | TESTED | Existing carousel verified for all fixture titles, empty/single states, keyboard duplicate isolation and reduced-motion CSS. Live homepage displayed 11 book links on c7ce658; full mobile interaction remains open. |
| 8 | Picha za WhatsApp | P1 | NOT STARTED | Pending discovery and verification |
| 9 | Direct book links | P1 | TESTED | All 11 public book URLs verified on 98bad5c. Draft fixtures confirm published-only Share in receipts/library, exact public links without referral or reader data, and continued protected reading after archive. |

## Author Onboarding & Access

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 10 | Invitation links | P0 | TESTED | Existing shared links and email invite paths covered by isolated API tests. Email invite checks account, expiry, reuse and confirmed redemption; hosted email delivery remains open. |
| 11 | Registration, login na email verification | P0 | INVESTIGATING | Isolated tests enforce confirmed accounts and preserve invite target across Auth callback; real signup/login/verification/reset round trip still open. |
| 12 | Author profile na KYC | P0 | INVESTIGATING | Profile edit exists. Identity verification policy, workflow and acceptance evidence still open. Invitation does not establish KYC. |
| 13 | Dashboard sahihi baada ya login | P0 | TESTED | Isolated API fixture transitions invited reader to author workspace using refreshed role; hosted login/browser routing still open. |
| 14 | Author permissions frontend/backend | P0 | INVESTIGATING | Marketplace regression covers permission before and after invite plus ownership boundaries; hosted front-to-back acceptance pending. |
| 15 | Admin kusimamisha/kurejesha akaunti | P1 | TESTED | Isolated API regression verifies admin-only restrict/reactivate using verified actor; hosted account changes and database RPC lifecycle remain unverified. |

## Book Management

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 16 | Hariri kitabu kilichochapishwa | P0 | TESTED | Owner editing covered by synthetic regression workflow |
| 17 | Badilisha PDF | P0 | TESTED | Replacement creates version snapshot; valid PDF and regenerated sample tested |
| 18 | Ondoa kitabu sokoni | P0 | TESTED | Existing admin archive removes a published book from public sale without deleting its PDF; fixture rejects new checkout and preserves both paid reader paths. Author self-service not verified. |
| 19 | Hifadhi haki za wanunuzi wa zamani | P0 | INVESTIGATING | Archive-transition fixture preserves protected reading for paid guest and account; original-vs-latest edition policy not decided |
| 20 | Badilisha cover | P1 | TESTED | Isolated published cover replacement preserves PDF, price, public route and prior snapshot; hosted upload unverified. |
| 21 | Badilisha bei na maelezo | P1 | TESTED | Isolated published price and description update preserves slug, publication state and prior snapshot; hosted editor acceptance remains open. |
| 22 | Upload errors | P0 | TESTED | Malformed replacement leaves active file untouched; blank-slug upload now matches title entry and renaming without an explicit slug preserves the existing route (isolated regressions, not live) |
| 23 | Automatic PDF preview | P1 | TESTED | First full-PDF attachment and later replacement both create a private two-page sample in fixtures; hosted storage unverified. |
| 24 | Direct publishing kwa waandishi walioidhinishwa | P0 | TESTED | Book-workflow fixture exercises owner publication and state checks; hosted publish and KYC policy still open. |
| 25 | Book version management | P1 | TESTED | Owner-only history of 50 recent metadata snapshots; PDF paths and internal actor data omitted. Restoration and edition entitlement policy remain open. |
| 26 | Product bundles | P2 | NOT STARTED | Pending discovery and verification |

## Checkout & Payments

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 27 | Provider Unreachable | P0 | TESTED | Uncertain provider timeout preserves pending order and retry key; not a live payment |
| 28 | Malipo yamefaulu lakini library haina kitabu | P0 | TESTED | Paid guest can reopen protected reading from email in local fixture; signed-in production records have entitlements; hosted flow not run |
| 29 | Pending payments | P0 | TESTED | Same-attempt retry, bounded age, and the read-only aged/unmatched queue covered; synthetic missing-reference matching does not authorize a retry. Merchant reconciliation remains open. |
| 30 | Cancelled/expired payments | P0 | TESTED | Fixtures reject false success for expired/cancelled attempts; external confirmation remains open. |
| 31 | Snippe webhook verification | P0 | TESTED | Invalid signature rejected and authoritative status checked in isolated API regression; no real webhook. |
| 32 | Duplicate payment processing | P0 | TESTED | Same request key and replayed verified event covered; isolated SQL prevents duplicate settlement. No hosted proof. |
| 33 | Payment reconciliation | P0 | INVESTIGATING | Offline exact-order UUID and amount/currency match triages synthetic provider rows without writes; ambiguous and unmatched rows stay unresolved. Authoritative merchant comparison remains unverified. |
| 34 | Purchase notifications | P1 | TESTED | Distinct buyer receipt and credited-author sale SMS plus guest email passed local tests; live delivery pending |
| 35 | Mitandao ya mobile money | P0 | BLOCKED | Merchant-specific coverage unverified. Snippe reported a Mixx by Yas collection issue; recovery and store impact not established. |

## Wallet & Withdrawals

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 36 | Automatic withdrawal | P0 | INVESTIGATING | Author and affiliate routes can reserve once per supplied operation; no automatic payout dispatch exists in this tranche. |
| 37 | Snippe Payout API | P0 | INVESTIGATING | Provider docs confirm API; no merchant sandbox credentials verified |
| 38 | Routine withdrawals bila manual admin | P0 | INVESTIGATING | Current production code path/config for automated payout not verified |
| 39 | Minimum TSh 10,000 | P0 | TESTED | TSh 10,000 UI and API guard + PGlite migration; live RPC still TSh 2,001 before approval |
| 40 | Ada TSh 2,000 | P0 | TESTED | TSh 2,000 included in requested author amount; isolated DB test checks TSh 8,000 net from TSh 10,000 |
| 41 | Zuia double withdrawals | P0 | INVESTIGATING | Atomic same-operation retry and unchanged fee/balance rules passed isolated SQL. A new operation can reserve separately; provider dispatch and multi-connection evidence remain open. |
| 42 | Rejesha salio baada ya definitive failure | P0 | INVESTIGATING | Fixture confirms existing declined state releases its reserve without recreating the original request. No provider terminal-failure classification or automated release implemented. |
| 43 | Wallet balance | P0 | TESTED | Scoped wallet totals handle paginated ledger and reserves; combined author/affiliate semantics still open. |
| 44 | Admin Author Balance Management | P0 | TESTED | Admin authorization, operation idempotency, stale check, reserves and atomic audit rollback verified in local SQL. Migration unapplied. |
| 45 | Wallet transaction history | P1 | TESTED | Author ledger transaction history includes signed adjustments/reversals; paginated owner-scoped fixture passed. |
| 46 | Downloadable statements | P1 | TESTED | Downloadable author wallet CSV includes transaction and withdrawal history, neutralizes text formula injection, omits contact details; local tests passed. |
| 47 | Withdrawal notifications | P1 | TESTED | Existing admin terminal update notifies account owner and rejects repeated or unauthorized updates in isolated tests; provider delivery is unverified. |

## Affiliate Marketing

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 48 | Commission ya 10% inayokosekana | P0 | TESTED | Observed one historical attributed sale with no affiliate credit; local migration fixes newly finalized sales only. No backfill. |
| 49 | Author 90% / affiliate 10% | P0 | TESTED | Fixed 90/10 confirmed on isolated DB for attribution snapshots at 0%, 10% and 20%; campaign UI/API no longer advertise a variable rate. |
| 50 | Author 100% bila affiliate | P0 | TESTED | Isolated SQL settlement gives author 100% when there is no attribution. |
| 51 | Production DB migration | P0 | BLOCKED | The matching baseline was retrieved read-only on 13 December and fixed System A passed locally. Automated approval review prevents exporting the private definition into this public repository; CI still runs four public fixtures. Full ordered migration rehearsal and release coordination remain before production application. No guard was bypassed. |
| 52 | Affiliate attribution | P0 | TESTED | Link attribution, old click compatibility, and self-referral rejection passed mocked API regressions; end-to-end provider workflow unverified. |
| 53 | Duplicate commissions | P0 | TESTED | Repeated settlement produced no second ledger entries in isolated DB. Concurrent provider delivery remains unverified. |
| 54 | Campaign management | P1 | TESTED | Isolated admin campaign create/pause, fixed rate, audit and invalid/expired/product availability checks pass; hosted campaign lifecycle remains open. |
| 55 | Affiliate dashboard na sales reports | P1 | TESTED | Affiliate dashboard direct Vercel route and private cache/index headers added; isolated dashboard API verifies scoped ledger, withdrawals, campaign eligibility and summary. Hosted sign-in and real financial totals remain open. |
| 56 | Affiliate withdrawals | P0 | INVESTIGATING | Active affiliate reservation and replay verified in isolated SQL; fee policy, shared balances and payout delivery not redefined or verified. |

## CRM

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 57 | Customer list ya mwandishi | P1 | NOT STARTED | Pending discovery and verification |
| 58 | Majina, email na simu kwa ruhusa | P1 | NOT STARTED | Pending discovery and verification |
| 59 | Customer export | P1 | NOT STARTED | Pending discovery and verification |
| 60 | Abandoned checkout tracking | P1 | NOT STARTED | Pending discovery and verification |
| 61 | Customer follow-up | P2 | NOT STARTED | Pending discovery and verification |
| 62 | Feedback | P2 | TESTED | Only verified paid buyers can submit pending review; manual access grants and failed purchases rejected by isolated tests. General CRM feedback workflows remain open. |
| 63 | Marketing consent | P0 | NOT STARTED | Pending discovery and verification |
| 64 | Segmentation | P2 | NOT STARTED | Pending discovery and verification |
| 65 | Taarifa ya vitabu vipya kwa ridhaa | P2 | NOT STARTED | Pending discovery and verification |

## Digital Marketing

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 66 | Meta Pixel | P1 | NOT STARTED | Pending discovery and verification |
| 67 | Per-author Meta Pixel | P1 | NOT STARTED | Pending discovery and verification |
| 68 | Conversions API | P1 | NOT STARTED | Pending discovery and verification |
| 69 | Purchase event | P1 | NOT STARTED | Pending discovery and verification |
| 70 | InitiateCheckout event | P1 | NOT STARTED | Pending discovery and verification |
| 71 | ViewContent event | P1 | NOT STARTED | Pending discovery and verification |
| 72 | Deduplicate conversions | P1 | NOT STARTED | Pending discovery and verification |
| 73 | Campaign management | P2 | NOT STARTED | Pending discovery and verification |
| 74 | Marketing performance analytics | P2 | NOT STARTED | Pending discovery and verification |
| 75 | Author promotion | P2 | NOT STARTED | Pending discovery and verification |
| 76 | Featured books/authors | P2 | NOT STARTED | Pending discovery and verification |

## SEO

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 77 | Vitabu vitafutike Google | P1 | NOT STARTED | Pending discovery and verification |
| 78 | Dynamic titles/descriptions | P1 | TESTED | Isolated server response tests verify canonical book and author titles, description precedence, escaping and fallbacks. This is not evidence of Google indexing or WhatsApp rendering. |
| 79 | Dynamic XML sitemap | P1 | TESTED | Sitemap route present on public release; full indexing excluded. |
| 80 | Robots.txt | P1 | TESTED | Robots routing checked on public release; private paths kept distinct from public author paths. |
| 81 | Book structured data | P1 | TESTED | Public book structured data checked; Google indexing not established. |
| 82 | Author structured data | P1 | TESTED | Public author structured data checked; Google indexing not established. |
| 83 | Canonical URLs | P1 | TESTED | Author canonical metadata tested locally; other routes not all verified |
| 84 | Open Graph | P1 | TESTED | Public book Open Graph values checked; actual WhatsApp card remains open under #8. |
| 85 | Search Console indexing verification | P1 | NOT STARTED | Actual Search Console indexing unverified; sitemap or local test does not prove indexing. |
| 86 | Search-friendly author pages | P1 | TESTED | Canonical author route metadata, eligibility and sitemap/discovery verified locally; production and Search Console still pending. |

## Author Dashboard & UI/UX

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 87 | Panga dashboard upya | P1 | NOT STARTED | Pending discovery and verification |
| 88 | Navigation | P1 | NOT STARTED | Pending discovery and verification |
| 89 | Sales/wallet/customer analytics | P1 | INVESTIGATING | Author-only paginated activity, title-level summary and wallet statements now implemented; consent-based CRM analytics remains open |
| 90 | Mobile responsiveness | P1 | NOT STARTED | Pending discovery and verification |
| 91 | Error messages | P1 | NOT STARTED | Pending discovery and verification |
| 92 | Loading/empty states | P2 | NOT STARTED | Pending discovery and verification |
| 93 | Sales performance kwa kila kitabu | P1 | TESTED | Owner-only per-book paid non-test order counts and gross amounts, with pagination and ownership checks; local tests passed. Gross revenue is distinguished from ledger earnings. |
| 94 | Zana za marketing pamoja | P2 | NOT STARTED | Pending discovery and verification |
| 95 | Author public profile management | P1 | TESTED | Existing owner profile update tested; public storefront link added to profile area. Hosted display and acceptance remain open. |

## Security & Admin

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 96 | RLS | P0 | INVESTIGATING | RLS enabled on seven live tables; scope of effective policies not fully verified |
| 97 | PDF kamili private | P0 | INVESTIGATING | Production full PDF and derived reader cache buckets are private; per-object paths and role policies not exhaustively verified |
| 98 | Signed download URLs | P0 | INVESTIGATING | Guest fragment link unlocks only protected copy in test; revoked denied; hosted signed access not run |
| 99 | Author isolation | P0 | INVESTIGATING | Author sales endpoint tests enforce ownership and omit customer contacts; broader isolation remains open |
| 100 | Role-based access | P0 | TESTED | Anonymous, reader and suspended accounts cannot use protected author/admin APIs in isolated tests; broader hosted permissions remain open. |
| 101 | Financial audit logs | P0 | INVESTIGATING | Atomic audit entry added for admin wallet adjustment; wider ledger/admin audit coverage not complete. |
| 102 | Fraud prevention | P0 | NOT STARTED | Pending discovery and verification |
| 103 | Backup/recovery | P1 | NOT STARTED | Pending discovery and verification |
| 104 | Terms/Privacy/Refund | P1 | TESTED | Existing terms renderer now describes the in-store reading action; receipt and Library no longer promise unsupported downloads. Full policy approval and offline reading are outside this fixture. |
| 105 | Admin financial reports | P1 | TESTED | Admin-only financial summary separately aggregates verified paid orders, ledger accounts and withdrawal status; pagination and authorization tested. Not merchant reconciliation. |

## Testing & Deployment

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 106 | Regressioni ya book-workflow.test.mjs | P0 | TESTED | Historic failure reproduced, then suite passed after focused change |
| 107 | Author permission tests | P0 | TESTED | Reader/non-owner denied before signing/upload/inspect; owner valid replacement passes in fixtures |
| 108 | Affiliate integration tests | P0 | NOT STARTED | Pending discovery and verification |
| 109 | Withdrawal integration tests | P0 | INVESTIGATING | Isolated threshold, fee, grants and reservation pass; external payouts and definitive-failure recovery remain open. |
| 110 | Database migrations | P0 | INVESTIGATING | Five separate PGlite fixtures verified 13 December: historical settlement, withdrawal minimum, atomic admin adjustment, idempotent reservation and guarded fixed System A. These are not the full migration chain. |
| 111 | Review PR #17 | P0 | TESTED | PR #17 one-line normalization reviewed; tested stable ID and legacy cases instead |
| 112 | Review full-system audit branch | P0 | TESTED | Exact GitHub comparison against draft baseline ee9d243: 0 audit-branch-only commits/files; merge base dcff480. No cherry-pick necessary. Current draft regressions cover affected book-editor and marketplace code; hosted acceptance is separate. |
| 113 | E2E checkout | P0 | INVESTIGATING | One isolated API test connects checkout, invalid signature, pending verification, replay, and buyer library. Real Snippe-to-library remains unverified. |
| 114 | E2E author workflow | P0 | INVESTIGATING | Synthetic invite-to-author workspace passed; actual Auth, profile review and hosted author journeys are still open. |
| 115 | Preview verification | P0 | BLOCKED | Exact Draft PR #18 passed CI; no verified isolated hosted preview aligned to the intended release. |
| 116 | Production verification | P0 | BLOCKED | Public site serves existing release; signed-off migration and separately approved, validated production rollout still required. |
| 117 | Monitoring/error tracking | P1 | NOT STARTED | Pending discovery and verification |

## Incremental verification — 13 December 2026

Base production commit observed: `c7ce658`, Vercel Ready, public homepage, individual book, ID author page and checkout form opened. No live payment or payout initiated. Local continuation: 216/216 node tests, syntax check and production asset build passed. Seven additional IDs are scoped TESTED, giving 49 TESTED / 23 INVESTIGATING / 48−7 = 41 NOT STARTED / 4 BLOCKED = 117. The author dashboard now omits raw buyer contacts and unpaid orders; no CRM consent workflow was introduced. This is not a production acceptance sign-off.

## Evidence references and handoff
- Public baseline `98bad5c`: IDs 1, 2, 4, 9, 79–84 checked on applicable routes. This does not certify the other 107 requirements.
- Draft verification: `npm run check`, `npm run build`, and `npm test`; see exact head and GitHub Actions result before acceptance.
- Isolated database evidence: `tests/database/payment-settlement.mjs`, `withdrawal-minimum.mjs`, and `admin-author-balance.mjs`. No database migration, real payment, payout, SMS delivery, or production deployment was performed for this candidate.
- Next: #36–42 withdrawal lifecycle, #10–15 and #114 onboarding/end-to-end roles, and verification of unproven CRM, marketing and catalog features. Keep infrastructure-only items open until independently verified with approval. See [release runbook](DEPLOYMENT_AND_ROLLBACK_RUNBOOK.md).

## Continuation — 13 December 2026, tranche 2

Local verification: 227/227 Node tests, syntax check, build and all four isolated SQL fixtures passed. 58 TESTED, 22 INVESTIGATING, 33 NOT STARTED, 4 BLOCKED; 59 without scoped TESTED evidence. New scoped IDs: 25, 45, 46, 47, 62, 93, 95, 100, 105. None is a hosted acceptance sign-off. No main merge, live money movement, private migration export or production deployment.

Outstanding items by current register state (not a declaration of permanent impossibility):

### BLOCKED

- #35 — Mitandao ya mobile money: Merchant-specific coverage unverified. Snippe reported a Mixx by Yas collection issue; recovery and store impact not established.
- #51 — Production DB migration: The matching baseline was retrieved read-only on 13 December and fixed System A passed locally. Automated approval review prevents exporting the private definition into this public repository; CI still runs four public fixtures. Full ordered migration rehearsal and release coordination remain before production application. No guard was bypassed.
- #115 — Preview verification: Exact Draft PR #18 passed CI; no verified isolated hosted preview aligned to the intended release.
- #116 — Production verification: Public site serves existing release; signed-off migration and separately approved, validated production rollout still required.

### INVESTIGATING

- #3 — Viungo vya zamani vya waandishi: Unambiguous old links redirect; ambiguous Dr Swabur legacy slug fails closed. Local 13 December patch detects duplicate profile/book-credit matches beyond a smaller server page cap and bounds row/request work. Canonical ID route works. Historical alias mapping and hosted behavior remain open.
- #11 — Registration, login na email verification: Isolated tests enforce confirmed accounts and preserve invite target across Auth callback; real signup/login/verification/reset round trip still open.
- #12 — Author profile na KYC: Profile edit exists. Identity verification policy, workflow and acceptance evidence still open. Invitation does not establish KYC.
- #14 — Author permissions frontend/backend: Marketplace regression covers permission before and after invite plus ownership boundaries; hosted front-to-back acceptance pending.
- #19 — Hifadhi haki za wanunuzi wa zamani: Archive-transition fixture preserves protected reading for paid guest and account; original-vs-latest edition policy not decided
- #33 — Payment reconciliation: Offline exact-order UUID and amount/currency match triages synthetic provider rows without writes; ambiguous and unmatched rows stay unresolved. Authoritative merchant comparison remains unverified.
- #36 — Automatic withdrawal: Author and affiliate routes can reserve once per supplied operation; no automatic payout dispatch exists in this tranche.
- #37 — Snippe Payout API: Provider docs confirm API; no merchant sandbox credentials verified
- #38 — Routine withdrawals bila manual admin: Current production code path/config for automated payout not verified
- #41 — Zuia double withdrawals: Atomic same-operation retry and unchanged fee/balance rules passed isolated SQL. A new operation can reserve separately; provider dispatch and multi-connection evidence remain open.
- #42 — Rejesha salio baada ya definitive failure: Fixture confirms existing declined state releases its reserve without recreating the original request. No provider terminal-failure classification or automated release implemented.
- #56 — Affiliate withdrawals: Active affiliate reservation and replay verified in isolated SQL; fee policy, shared balances and payout delivery not redefined or verified.
- #89 — Sales/wallet/customer analytics: Author-only paginated activity, title-level summary and wallet statements now implemented; consent-based CRM analytics remains open
- #96 — RLS: RLS enabled on seven live tables; scope of effective policies not fully verified
- #97 — PDF kamili private: Production full PDF and derived reader cache buckets are private; per-object paths and role policies not exhaustively verified
- #98 — Signed download URLs: Guest fragment link unlocks only protected copy in test; revoked denied; hosted signed access not run
- #99 — Author isolation: Author sales endpoint tests enforce ownership and omit customer contacts; broader isolation remains open
- #101 — Financial audit logs: Atomic audit entry added for admin wallet adjustment; wider ledger/admin audit coverage not complete.
- #109 — Withdrawal integration tests: Isolated threshold, fee, grants and reservation pass; external payouts and definitive-failure recovery remain open.
- #110 — Database migrations: Five separate PGlite fixtures verified 13 December: historical settlement, withdrawal minimum, atomic admin adjustment, idempotent reservation and guarded fixed System A. These are not the full migration chain.
- #113 — E2E checkout: One isolated API test connects checkout, invalid signature, pending verification, replay, and buyer library. Real Snippe-to-library remains unverified.
- #114 — E2E author workflow: Synthetic invite-to-author workspace passed; actual Auth, profile review and hosted author journeys are still open.

### NOT STARTED

- #8 — Picha za WhatsApp: Pending discovery and verification
- #26 — Product bundles: Pending discovery and verification
- #57 — Customer list ya mwandishi: Pending discovery and verification
- #58 — Majina, email na simu kwa ruhusa: Pending discovery and verification
- #59 — Customer export: Pending discovery and verification
- #60 — Abandoned checkout tracking: Pending discovery and verification
- #61 — Customer follow-up: Pending discovery and verification
- #63 — Marketing consent: Pending discovery and verification
- #64 — Segmentation: Pending discovery and verification
- #65 — Taarifa ya vitabu vipya kwa ridhaa: Pending discovery and verification
- #66 — Meta Pixel: Pending discovery and verification
- #67 — Per-author Meta Pixel: Pending discovery and verification
- #68 — Conversions API: Pending discovery and verification
- #69 — Purchase event: Pending discovery and verification
- #70 — InitiateCheckout event: Pending discovery and verification
- #71 — ViewContent event: Pending discovery and verification
- #72 — Deduplicate conversions: Pending discovery and verification
- #73 — Campaign management: Pending discovery and verification
- #74 — Marketing performance analytics: Pending discovery and verification
- #75 — Author promotion: Pending discovery and verification
- #76 — Featured books/authors: Pending discovery and verification
- #77 — Vitabu vitafutike Google: Pending discovery and verification
- #85 — Search Console indexing verification: Actual Search Console indexing unverified; sitemap or local test does not prove indexing.
- #87 — Panga dashboard upya: Pending discovery and verification
- #88 — Navigation: Pending discovery and verification
- #90 — Mobile responsiveness: Pending discovery and verification
- #91 — Error messages: Pending discovery and verification
- #92 — Loading/empty states: Pending discovery and verification
- #94 — Zana za marketing pamoja: Pending discovery and verification
- #102 — Fraud prevention: Pending discovery and verification
- #103 — Backup/recovery: Pending discovery and verification
- #108 — Affiliate integration tests: Pending discovery and verification
- #117 — Monitoring/error tracking: Pending discovery and verification

