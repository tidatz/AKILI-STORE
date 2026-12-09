# AKILI STORE — Master Completion Register

Baseline: `dcff48022b02e0be68979e3b48db789122f38a93`. Scope: original IDs 1–117. Counts from source rows: **57 P0 / 48 P1 / 12 P2**. Labels below are concise; ID maps to the owner's directive. `TESTED` means the scoped change or check passed locally, not a production closure. Unknown fields are pending, not passed. Draft PR #18 head 3f777b4 passed GitHub CI; this separate System A patch remains local. No isolated hosted preview or new production release has been verified.


## Reader Storefront

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 1 | Author Storefront | P0 | TESTED | Canonical ID routing and SSR • storefront suite |
| 2 | Author ID katika viungo | P0 | TESTED | Links use stable author UUID • storefront suite |
| 3 | Viungo vya zamani vya waandishi | P1 | TESTED | Redirect unambiguous historical links; refuse ambiguity • storefront suite |
| 4 | Vitabu vya mwandishi husika pekee | P0 | TESTED | Published books bound to exact author • storefront suite |
| 5 | Preview za vitabu | P1 | NOT STARTED | Pending discovery and verification |
| 6 | Search, categories, filters na sorting | P1 | NOT STARTED | Pending discovery and verification |
| 7 | Carousel ya vitabu | P2 | NOT STARTED | Pending discovery and verification |
| 8 | Picha za WhatsApp | P1 | NOT STARTED | Pending discovery and verification |
| 9 | Direct book links | P1 | NOT STARTED | Pending discovery and verification |

## Author Onboarding & Access

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 10 | Invitation links | P0 | NOT STARTED | Pending discovery and verification |
| 11 | Registration, login na email verification | P0 | NOT STARTED | Pending discovery and verification |
| 12 | Author profile na KYC | P0 | NOT STARTED | Pending discovery and verification |
| 13 | Dashboard sahihi baada ya login | P0 | NOT STARTED | Pending discovery and verification |
| 14 | Author permissions frontend/backend | P0 | NOT STARTED | Pending discovery and verification |
| 15 | Admin kusimamisha/kurejesha akaunti | P1 | NOT STARTED | Pending discovery and verification |

## Book Management

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 16 | Hariri kitabu kilichochapishwa | P0 | TESTED | Owner editing covered by synthetic regression workflow |
| 17 | Badilisha PDF | P0 | TESTED | Replacement creates version snapshot; valid PDF and regenerated sample tested |
| 18 | Ondoa kitabu sokoni | P0 | NOT STARTED | Pending discovery and verification |
| 19 | Hifadhi haki za wanunuzi wa zamani | P0 | INVESTIGATING | Archived buyer retained protected access in fixtures; original-vs-latest policy not decided |
| 20 | Badilisha cover | P1 | NOT STARTED | Pending discovery and verification |
| 21 | Badilisha bei na maelezo | P1 | NOT STARTED | Pending discovery and verification |
| 22 | Upload errors | P0 | TESTED | Malformed replacement leaves active file untouched in regression suite |
| 23 | Automatic PDF preview | P1 | NOT STARTED | Pending discovery and verification |
| 24 | Direct publishing kwa waandishi walioidhinishwa | P0 | NOT STARTED | Pending discovery and verification |
| 25 | Book version management | P1 | NOT STARTED | Pending discovery and verification |
| 26 | Product bundles | P2 | NOT STARTED | Pending discovery and verification |

## Checkout & Payments

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 27 | Provider Unreachable | P0 | TESTED | Uncertain provider timeout preserves pending order and retry key; not a live payment |
| 28 | Malipo yamefaulu lakini library haina kitabu | P0 | TESTED | Paid guest can reopen protected reading from email in local fixture; signed-in production records have entitlements; hosted flow not run |
| 29 | Pending payments | P0 | INVESTIGATING | Pending works locally for established provider reference; recovery without reference needs work |
| 30 | Cancelled/expired payments | P0 | NOT STARTED | Pending discovery and verification |
| 31 | Snippe webhook verification | P0 | INVESTIGATING | Provider signing docs and code checked; no real webhook exercised |
| 32 | Duplicate payment processing | P0 | INVESTIGATING | Same-key retry tests pass; transactional hosted reconciliation remains untested |
| 33 | Payment reconciliation | P0 | NOT STARTED | Pending discovery and verification |
| 34 | Purchase notifications | P1 | TESTED | Distinct buyer receipt and credited-author sale SMS plus guest email passed local tests; live delivery pending |
| 35 | Mitandao ya mobile money | P0 | BLOCKED | Merchant-specific mobile wallet coverage not confirmed |

## Wallet & Withdrawals

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 36 | Automatic withdrawal | P0 | INVESTIGATING | Existing route reserves only, no automated payout processing verified |
| 37 | Snippe Payout API | P0 | INVESTIGATING | Provider docs confirm API; no merchant sandbox credentials verified |
| 38 | Routine withdrawals bila manual admin | P0 | INVESTIGATING | Current production code path/config for automated payout not verified |
| 39 | Minimum TSh 10,000 | P0 | TESTED | TSh 10,000 UI and API guard + PGlite migration; live RPC still TSh 2,001 before approval |
| 40 | Ada TSh 2,000 | P0 | TESTED | TSh 2,000 included in requested author amount; isolated DB test checks TSh 8,000 net from TSh 10,000 |
| 41 | Zuia double withdrawals | P0 | INVESTIGATING | Reservation boundary tested; concurrent real transaction and duplicate payout not tested |
| 42 | Rejesha salio baada ya definitive failure | P0 | NOT STARTED | Pending discovery and verification |
| 43 | Wallet balance | P0 | NOT STARTED | Pending discovery and verification |
| 44 | Admin Author Balance Management | P0 | NOT STARTED | Pending discovery and verification |
| 45 | Wallet transaction history | P1 | NOT STARTED | Pending discovery and verification |
| 46 | Downloadable statements | P1 | NOT STARTED | Pending discovery and verification |
| 47 | Withdrawal notifications | P1 | NOT STARTED | Pending discovery and verification |

## Affiliate Marketing

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 48 | Commission ya 10% inayokosekana | P0 | TESTED | Observed one historical attributed sale with no affiliate credit; local migration fixes newly finalized sales only. No backfill. |
| 49 | Author 90% / affiliate 10% | P0 | TESTED | Fixed 90/10 confirmed on isolated DB for attribution snapshots at 0%, 10% and 20%; campaign UI/API no longer advertise a variable rate. |
| 50 | Author 100% bila affiliate | P0 | TESTED | Isolated SQL settlement gives author 100% when there is no attribution. |
| 51 | Production DB migration | P0 | BLOCKED | Guarded System A migration passed against schema-only verification; isolated hosted preview and separate production migration approval remain. |
| 52 | Affiliate attribution | P0 | TESTED | Link attribution, old click compatibility, and self-referral rejection passed mocked API regressions; end-to-end provider workflow unverified. |
| 53 | Duplicate commissions | P0 | TESTED | Repeated settlement produced no second ledger entries in isolated DB. Concurrent provider delivery remains unverified. |
| 54 | Campaign management | P1 | NOT STARTED | Pending discovery and verification |
| 55 | Affiliate dashboard na sales reports | P1 | NOT STARTED | Pending discovery and verification |
| 56 | Affiliate withdrawals | P0 | NOT STARTED | Pending discovery and verification |

## CRM

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 57 | Customer list ya mwandishi | P1 | NOT STARTED | Pending discovery and verification |
| 58 | Majina, email na simu kwa ruhusa | P1 | NOT STARTED | Pending discovery and verification |
| 59 | Customer export | P1 | NOT STARTED | Pending discovery and verification |
| 60 | Abandoned checkout tracking | P1 | NOT STARTED | Pending discovery and verification |
| 61 | Customer follow-up | P2 | NOT STARTED | Pending discovery and verification |
| 62 | Feedback | P2 | NOT STARTED | Pending discovery and verification |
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
| 78 | Dynamic titles/descriptions | P1 | NOT STARTED | Pending discovery and verification |
| 79 | Dynamic XML sitemap | P1 | NOT STARTED | Pending discovery and verification |
| 80 | Robots.txt | P1 | NOT STARTED | Pending discovery and verification |
| 81 | Book structured data | P1 | NOT STARTED | Pending discovery and verification |
| 82 | Author structured data | P1 | NOT STARTED | Pending discovery and verification |
| 83 | Canonical URLs | P1 | TESTED | Author canonical metadata tested locally; other routes not all verified |
| 84 | Open Graph | P1 | NOT STARTED | Pending discovery and verification |
| 85 | Search Console indexing verification | P1 | NOT STARTED | Pending discovery and verification |
| 86 | Search-friendly author pages | P1 | TESTED | Author HTML served with profile metadata in local fixtures |

## Author Dashboard & UI/UX

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 87 | Panga dashboard upya | P1 | NOT STARTED | Pending discovery and verification |
| 88 | Navigation | P1 | NOT STARTED | Pending discovery and verification |
| 89 | Sales/wallet/customer analytics | P1 | INVESTIGATING | Author-only paginated activity implemented; full sales/wallet/CRM analytics integration remains open |
| 90 | Mobile responsiveness | P1 | NOT STARTED | Pending discovery and verification |
| 91 | Error messages | P1 | NOT STARTED | Pending discovery and verification |
| 92 | Loading/empty states | P2 | NOT STARTED | Pending discovery and verification |
| 93 | Sales performance kwa kila kitabu | P1 | INVESTIGATING | Title-level paid activity tested; aggregated performance and hosted view still need proof |
| 94 | Zana za marketing pamoja | P2 | NOT STARTED | Pending discovery and verification |
| 95 | Author public profile management | P1 | NOT STARTED | Pending discovery and verification |

## Security & Admin

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 96 | RLS | P0 | INVESTIGATING | RLS enabled on seven live tables; scope of effective policies not fully verified |
| 97 | PDF kamili private | P0 | INVESTIGATING | Production full PDF and derived reader cache buckets are private; per-object paths and role policies not exhaustively verified |
| 98 | Signed download URLs | P0 | INVESTIGATING | Guest fragment link unlocks only protected copy in test; revoked denied; hosted signed access not run |
| 99 | Author isolation | P0 | INVESTIGATING | Author sales endpoint tests enforce ownership and omit customer contacts; broader isolation remains open |
| 100 | Role-based access | P0 | NOT STARTED | Pending discovery and verification |
| 101 | Financial audit logs | P0 | NOT STARTED | Pending discovery and verification |
| 102 | Fraud prevention | P0 | NOT STARTED | Pending discovery and verification |
| 103 | Backup/recovery | P1 | NOT STARTED | Pending discovery and verification |
| 104 | Terms/Privacy/Refund | P1 | NOT STARTED | Pending discovery and verification |
| 105 | Admin financial reports | P1 | NOT STARTED | Pending discovery and verification |

## Testing & Deployment

| ID | Original requirement | Priority | State | Cause / implementation / test or blocker |
|---:|---|:---:|---|---|
| 106 | Regressioni ya book-workflow.test.mjs | P0 | TESTED | Historic failure reproduced, then suite passed after focused change |
| 107 | Author permission tests | P0 | TESTED | Reader/non-owner denied before signing/upload/inspect; owner valid replacement passes in fixtures |
| 108 | Affiliate integration tests | P0 | NOT STARTED | Pending discovery and verification |
| 109 | Withdrawal integration tests | P0 | NOT STARTED | Pending discovery and verification |
| 110 | Database migrations | P0 | INVESTIGATING | One forward migration tested on PGlite only; full migration chain not checked |
| 111 | Review PR #17 | P0 | TESTED | PR #17 one-line normalization reviewed; tested stable ID and legacy cases instead |
| 112 | Review full-system audit branch | P0 | INVESTIGATING | 4 commits ahead of main; integrated current regression slice, remaining branch-wide approval pending |
| 113 | E2E checkout | P0 | INVESTIGATING | Local checkout and guest email-to-reading verified in separate fixtures; end-to-end provider remains unverified |
| 114 | E2E author workflow | P0 | NOT STARTED | Pending discovery and verification |
| 115 | Preview verification | P0 | BLOCKED | Exact Draft PR #18 passed CI; no verified isolated hosted preview aligned to the intended release. |
| 116 | Production verification | P0 | BLOCKED | Public site serves existing release; signed-off migration and separately approved, validated production rollout still required. |
| 117 | Monitoring/error tracking | P1 | NOT STARTED | Pending discovery and verification |

## Evidence references

- IDs 1–4, 83, 86, 111: `docs/AUTHOR_STOREFRONT_REVIEW.md`, `netlify/public-authors.mjs`, server routes, `public/market.js`, `vercel.json`, `tests/public-author-storefront.test.mjs`. DB change: none. Production/preview: pending.
- IDs 16–17, 19, 22, 98–99, 106–107: `netlify/marketplace.mjs`, `tests/book-workflow.test.mjs`. DB change: none. Proof is limited to synthetic API/Storage fixtures; broader authorization/purchase policy remains pending.
- IDs 27, 29, 31–32: `netlify/functions/api.mjs`, `tests/checkout.test.mjs`. DB change: none. Snippe not contacted by tests.
- IDs 39–41: `netlify/marketplace.mjs`, `public/market.js`, `supabase/migrations/20261208214240_author_withdrawal_minimum.sql`, Node and isolated PostgreSQL-compatible fixtures. No production migration.
- All candidate changes currently exist as local patch changes against the verified baseline. No remote write, merge, preview, deployment or production migration was made. See the readiness and test execution reports.

## Follow-up candidate, not yet uploaded

Baseline for this add-on: Draft PR #18 head `63bb4c1614c98c109f3ee69e3b4dd1b3fe74108b`. Files: `netlify/lib.mjs`, `public/reader.js`, `netlify/buyer-receipts.mjs`, checkout settlement integration and author activity UI/API. Full Node suite: 148 passed, 0 failed. No migration needed for these add-ons; existing token and SMS delivery tables are reused. Preview/production: not verified.
