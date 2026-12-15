# AKILI STORE — Acceptance Criteria & QA Matrix

All criteria below are NOT RUN in this turn. Approval of design is separate from passing tests. Every recorded decision in the Decision Register must map to a test or explicit eligibility/feasibility gate; no missing data is to be counted as pass. Proposed test checklist below is baseline; QA expands to decision-level traceability after repo audit.

## UI-01 — Platform Identity
- [ ] UI-01-AC01: Public visitor can browse books without account.
- [ ] UI-01-AC02: reader, author, affiliate and admin each get correct workspace.
- [ ] UI-01-AC03: unauthorized requests denied server-side.

## UI-02 — Design System
- [ ] UI-02-AC01: Verify light/dark/system preferences, consistent typography and tokens.
- [ ] UI-02-AC02: keyboard focus visible.
- [ ] UI-02-AC03: contrast tested.
- [ ] UI-02-AC04: reduced-motion removes nonessential animation.
- [ ] UI-02-AC05: destructive controls distinct.

## UI-03 — Navigation & Menu
- [ ] UI-03-AC01: Each nav opens expected route.
- [ ] UI-03-AC02: role switcher shows only authorized roles.
- [ ] UI-03-AC03: direct book URL and back work.
- [ ] UI-03-AC04: notifications/search never leak other roles or tenants.

## UI-04 — Homepage
- [ ] UI-04-AC01: No hero/carousel rendered.
- [ ] UI-04-AC02: all approved public books discoverable and drafts absent.
- [ ] UI-04-AC03: categories/author section functional.
- [ ] UI-04-AC04: absent featured data hides section.
- [ ] UI-04-AC05: guest can start checkout.

## UI-05 — Book Catalog
- [ ] UI-05-AC01: Search matches supported fields and excludes unpublished content.
- [ ] UI-05-AC02: filter/sort combinations return correct count.
- [ ] UI-05-AC03: normalized category labels without losing legacy data.
- [ ] UI-05-AC04: pagination no duplicates.
- [ ] UI-05-AC05: back restores state.
- [ ] UI-05-AC06: keyboard-accessible loading and empty reset.

## UI-06 — Book Cards
- [ ] UI-06-AC01: Long title visible without clipping.
- [ ] UI-06-AC02: cover not cropped.
- [ ] UI-06-AC03: actions align within row.
- [ ] UI-06-AC04: actual price and rating correct.
- [ ] UI-06-AC05: no sample/badge where absent.
- [ ] UI-06-AC06: buy opens correct checkout and details opens correct book.

## UI-07 — Book Details
- [ ] UI-07-AC01: Direct old/new URLs resolve same book.
- [ ] UI-07-AC02: sold price server-verified.
- [ ] UI-07-AC03: own purchase CTA replaces buy.
- [ ] UI-07-AC04: unowned PDF denied.
- [ ] UI-07-AC05: safe preview only.
- [ ] UI-07-AC06: author/profile link correct.
- [ ] UI-07-AC07: sections hide absent data.
- [ ] UI-07-AC08: reviews verified.
- [ ] UI-07-AC09: share metadata correct.

## UI-08 — Author Storefront
- [ ] UI-08-AC01: Slug and legacy links resolve correct Author ID.
- [ ] UI-08-AC02: duplicate name cannot mix books.
- [ ] UI-08-AC03: no other author's books.
- [ ] UI-08-AC04: only approved public data, no KYC/contact.
- [ ] UI-08-AC05: store remains if approved and empty.
- [ ] UI-08-AC06: badge only by Admin.
- [ ] UI-08-AC07: SEO/share/QR point to canonical route.
- [ ] UI-08-AC08: unapproved store not public.

## UI-09 — Checkout & Payments
- [ ] UI-09-AC01: Guest and authenticated journeys succeed in sandbox.
- [ ] UI-09-AC02: wrong price/provider callback cannot unlock.
- [ ] UI-09-AC03: duplicate webhook creates one entitlement and ledger posting.
- [ ] UI-09-AC04: pending/unknown blocks retry.
- [ ] UI-09-AC05: verified failure safely permits retry.
- [ ] UI-09-AC06: resume after reload/timeout.
- [ ] UI-09-AC07: receipt and correct reader access.
- [ ] UI-09-AC08: no real payment without explicit authorization.

## UI-10 — My Library
- [ ] UI-10-AC01: Only entitled books visible.
- [ ] UI-10-AC02: no duplicate repurchase.
- [ ] UI-10-AC03: resume progress across devices and offline conflict recovery.
- [ ] UI-10-AC04: archive/unarchive retains entitlement.
- [ ] UI-10-AC05: permitted download only.
- [ ] UI-10-AC06: guest claim after proof.
- [ ] UI-10-AC07: updates respect original purchase rights.
- [ ] UI-10-AC08: private notes/progress not exposed.

## UI-11 — PDF Reader
- [ ] UI-11-AC01: Private PDF access checks all routes.
- [ ] UI-11-AC02: signed expiry renews safely.
- [ ] UI-11-AC03: no full PDF in sample requests.
- [ ] UI-11-AC04: page controls work across devices.
- [ ] UI-11-AC05: notes/bookmarks isolated.
- [ ] UI-11-AC06: scanned PDF search/TTS gracefully unavailable.
- [ ] UI-11-AC07: large PDF and network failure recover progress.
- [ ] UI-11-AC08: download permission enforced.
- [ ] UI-11-AC09: accessibility test and fallback.

## UI-12 — Login & Registration
- [ ] UI-12-AC01: Verify signin/recovery/Google and phone/email ownership in available sandbox.
- [ ] UI-12-AC02: invite token cannot be reused or escalate.
- [ ] UI-12-AC03: KYC blocks publishing.
- [ ] UI-12-AC04: user cannot self-assign role.
- [ ] UI-12-AC05: linking/guest claiming requires proof.
- [ ] UI-12-AC06: MFA protects Admin and sensitive actions.
- [ ] UI-12-AC07: revoke sessions.
- [ ] UI-12-AC08: deletion preserves necessary records and denies access.

## UI-13 — Author Dashboard
- [ ] UI-13-AC01: Author sees only own data.
- [ ] UI-13-AC02: metrics reconcile to verified orders.
- [ ] UI-13-AC03: date filters accurate.
- [ ] UI-13-AC04: saldos available/pending/reserved separate from revenue.
- [ ] UI-13-AC05: actions route to correct modules.
- [ ] UI-13-AC06: KYC and approval state live.
- [ ] UI-13-AC07: widgets cannot expose private data.
- [ ] UI-13-AC08: usable on phone.

## UI-14 — Book Editor
- [ ] UI-14-AC01: Create draft on phone.
- [ ] UI-14-AC02: changing price/cover does not force PDF upload.
- [ ] UI-14-AC03: save survives disconnect/conflict.
- [ ] UI-14-AC04: upload validation + retry.
- [ ] UI-14-AC05: generated sample cannot expose full PDF.
- [ ] UI-14-AC06: preview matches actual template.
- [ ] UI-14-AC07: approved version stays live until revision review.
- [ ] UI-14-AC08: rollback verified, legacy links and existing entitlements preserved.
- [ ] UI-14-AC09: cross-author edit denied.

## UI-15 — Sales Analytics
- [ ] UI-15-AC01: Verified order sums match ledger.
- [ ] UI-15-AC02: duplicate events deduped.
- [ ] UI-15-AC03: dates/timezone correct.
- [ ] UI-15-AC04: no divide-by-zero or fabricated CAC/ROAS.
- [ ] UI-15-AC05: unknown traffic not misattributed.
- [ ] UI-15-AC06: consent blocks external events.
- [ ] UI-15-AC07: separate author scopes.
- [ ] UI-15-AC08: refunds visible separately.
- [ ] UI-15-AC09: reports reproducible with filters and definitions.

## UI-16 — Wallet & Withdrawals
- [ ] UI-16-AC01: Use sandbox to validate min, fee and both exact debit/net display after existing policy confirmed.
- [ ] UI-16-AC02: concurrent requests cannot overdraw.
- [ ] UI-16-AC03: reserve once.
- [ ] UI-16-AC04: unknown outcomes cannot retry.
- [ ] UI-16-AC05: terminal failure releases once.
- [ ] UI-16-AC06: success verified.
- [ ] UI-16-AC07: append-only ledger and reconciliation.
- [ ] UI-16-AC08: destination change blocked until verified.
- [ ] UI-16-AC09: no cross-author access.
- [ ] UI-16-AC10: no live test without approval.

## UI-17 — CRM & Marketing
- [ ] UI-17-AC01: Author sees own authorized records only.
- [ ] UI-17-AC02: channel consent enforced at send/export.
- [ ] UI-17-AC03: unsubscribe suppresses future sends.
- [ ] UI-17-AC04: duplicate event not double-send.
- [ ] UI-17-AC05: UTM link works and no private data in URL.
- [ ] UI-17-AC06: reports reconcile verified conversions.
- [ ] UI-17-AC07: no ad spend or paid message without approval.

## UI-18 — Affiliate Dashboard
- [ ] UI-18-AC01: Approval required.
- [ ] UI-18-AC02: disabled program blocks new eligible referral without deleting earned rights.
- [ ] UI-18-AC03: valid attribution one commission on verified order.
- [ ] UI-18-AC04: duplicate callback dedup.
- [ ] UI-18-AC05: no buyer PII.
- [ ] UI-18-AC06: refunds compensating ledger entries.
- [ ] UI-18-AC07: leaderboard opt-in.
- [ ] UI-18-AC08: eligibility/fee/funding proven before enabling payouts.
- [ ] UI-18-AC09: author 100% entitlement conserved.

## UI-19 — Admin Dashboard
- [ ] UI-19-AC01: Permissions enforced by backend and tested across roles.
- [ ] UI-19-AC02: approval actions auditable with reason.
- [ ] UI-19-AC03: no arbitrary balance edits or mark-paid.
- [ ] UI-19-AC04: refund and reconciliation state verified.
- [ ] UI-19-AC05: secrets not rendered.
- [ ] UI-19-AC06: backup restore trial separate.
- [ ] UI-19-AC07: emergency stop scoped and reversible.
- [ ] UI-19-AC08: cost controls prevent unapproved usage.
- [ ] UI-19-AC09: dashboard status based on evidence.

## UI-20 — Mobile UX & Accessibility
- [ ] UI-20-AC01: At 320, 375, 390, 768, 1024 and 1440 CSS px (proposed test widths), no page-wide overflow except allowed document/table view.
- [ ] UI-20-AC02: keyboard/focus/screen reader and zoom/reflow test.
- [ ] UI-20-AC03: target 44px controls.
- [ ] UI-20-AC04: contrast and reduced motion verified.
- [ ] UI-20-AC05: PWA install only when supported.
- [ ] UI-20-AC06: logout purges private caches.
- [ ] UI-20-AC07: offline does not mark payments complete.
- [ ] UI-20-AC08: manual low-speed journeys.
- [ ] UI-20-AC09: target LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 under specified measurement conditions.
- [ ] UI-20-AC10: record actual results, not assumed compliance.

## Cross-cutting release gates — mandatory
- [ ] Build, typecheck, lint and existing unit/integration tests green at pinned commit; baseline and new regression tests recorded (no invented counts).
- [ ] Four roles plus guest checked for routes, API/RLS, storage, tenant isolation, privilege escalation; protect KYC, buyer data and PDFs. No secrets in client bundles or logs.
- [ ] Sandbox checkout/dedupe/webhook signature/amount mismatch/pending, failure, retries, refund and reconciliation; payout concurrency and unknown provider outcomes; verify exact author/affiliate accounting and funds source. No real transactions unless explicitly approved.
- [ ] Migration dry-run against sanitized/isolated data, backups restored in test, backwards compatibility and rollback/forward repair; never restore over live financial records to undo UI changes.
- [ ] Old URLs, old orders, existing purchase rights, existing auth and author edits preserved. Regression of all high-priority issues from original 117 list to be mapped, not presumed resolved.
- [ ] Manual mobile tests on Android, iPhone, tablet and desktop, supported browsers and throttled network; automated end-to-end, keyboard, screen reader, contrast, focus, reflow, reduced motion; field vs lab metrics distinguished.
- [ ] External integrations tested with sandbox/authorized accounts and consent. Unavailable dependencies isolated with honest disabled states; owner explicitly accepts any deferred scope. No paid services without budget decision.
- [ ] Evidence per decision: decision ID, test ID, user role, environment, commit, setup, steps, expected vs observed, screenshot/log redacted, status PASS/FAIL/BLOCKED/NOT RUN, issue, reviewer.
- [ ] Owner receives screenshots plus protected interactive preview and accepts complete redesign; production gate requires separate explicit approval on exact commit, migration/rollback plan and actual readiness report.
