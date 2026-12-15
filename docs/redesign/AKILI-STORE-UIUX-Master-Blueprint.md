# AKILI STORE — Complete UI/UX Master Blueprint

Date: 15 Desemba 2026 | v1.0 | UI-01–UI-20 decision approval: 20/20 | Implementation: not started in this turn.

Source: owner decisions in this conversation; UI-01 and UI-02 wording reconstructed from the retained prior summary (choice codes preserved). No repository or live system was inspected in this turn. The following is a specification, not proof of existing functionality.

## Non-negotiable constraints
- Existing repository tidatz/AKILI-STORE and akilistore.com; retain existing architecture unless evidence and owner authorize change.
- No production change, main merge, migration, real payment, payout, paid SMS or marketing spend in this planning stage. No new costs without approval.
- Reader-first, no cart, guest checkout, private PDFs, backend authorization and verified payments. Authors invite-only and KYC before publication. Append-only wallet ledger, data privacy and consent.
- Authors receive 100% of book price; affiliate 10% eligible transactions; author withdrawal minimum TSh 10,000 and fee TSh 2,000; verify existing method and funding before activation.
- Existing purchaser entitlements and legacy URLs preserved. Prior decisions cannot be silently changed; later explicit decisions take precedence where overlapping.

## UI design modules
### UI-01 — Platform Identity
Reader-first public bookstore; author workspace SaaS; admin operations, separate affiliate role. One account with only authorized workspaces.

Acceptance overview: Public visitor can browse books without account; reader, author, affiliate and admin each get correct workspace; unauthorized requests denied server-side.

### UI-02 — Design System
Use DM Sans, red #D92332, navy #08152F, white #FFFFFF, gray #F5F6F8; light surfaces; editorial storefront and professional SaaS dashboards; 8–12px corners, adaptive density, outline icons; light/dark/system; primary, secondary, destructive states; motion with reduced-motion support. Define semantic tokens for focus, errors, success and disabled states; exact extra tokens proposed pending preview.

Acceptance overview: Verify light/dark/system preferences, consistent typography and tokens; keyboard focus visible; contrast tested; reduced-motion removes nonessential animation; destructive controls distinct.

### UI-03 — Navigation & Menu
Minimal public nav; mobile Mwanzo/Tafuta/Maktaba/Akaunti; focused book page/back. Role switcher; author sidebar (UI-13 later adds mobile bottom + drawer); grouped admin nav; separate affiliate workspace. Global notifications and role-scoped search; Kiswahili default, English optional.

Acceptance overview: Each nav opens expected route; role switcher shows only authorized roles; direct book URL and back work; notifications/search never leak other roles or tenants.

### UI-04 — Homepage
Hybrid discovery homepage; no hero or carousel; search access, category chips, all approved books (paged), optional admin featured, authors section, adaptive signed-in personalization, buy CTA, guest discovery/checkout, minimal footer.

Acceptance overview: No hero/carousel rendered; all approved public books discoverable and drafts absent; categories/author section functional; absent featured data hides section; guest can start checkout.

### UI-05 — Book Catalog
Responsive grid (2 mobile, 3 tablet, 4–5 desktop target); instant search title, author, category and description; official categories plus author suggestions; inline mobile filters category/price/author/language where data exists; adaptive sort (newest for browse, relevance search; price and A–Z); infinite scroll with accessible fallback; preserve filters/scroll; result count and useful empty state.

Acceptance overview: Search matches supported fields and excludes unpublished content; filter/sort combinations return correct count; normalized category labels without losing legacy data; pagination no duplicates; back restores state; keyboard-accessible loading and empty reset.

### UI-06 — Book Cards
Premium editorial card; entire portrait 2:3 cover contained; full title, plain author name, category, prominent price; verified ratings only; full-width buy; sample CTA only if exists; no wishlist; conditional truthful badges; cover/title opens details; equal row heights; skeleton.

Acceptance overview: Long title visible without clipping; cover not cropped; actions align within row; actual price and rating correct; no sample/badge where absent; buy opens correct checkout and details opens correct book.

### UI-07 — Book Details
Hybrid sales page; focused header back/logo/share; adaptive cover/gallery; optional author sales headline; sanitized rich content; optional benefits/contents; desktop sample modal/mobile sample reader; available metadata; author photo/bio/store link; verified buyer reviews; platform/book FAQ; inline and sticky mobile buy; checkout page; owned book read+library; social sharing; related same-author/category; main expanded/secondary accordion; template with optional sections.

Acceptance overview: Direct old/new URLs resolve same book; sold price server-verified; own purchase CTA replaces buy; unowned PDF denied; safe preview only; author/profile link correct; sections hide absent data; reviews verified; share metadata correct.

### UI-08 — Author Storefront
Personal Brand Store; readable slug, author branding and Powered by AKILI STORE, optional banner; adaptive profile, Admin-authorized badge; adaptive tabs; all approved own books; author manually features, hide if none; adaptive search; no public personal contact; book count only; eligible offers/bundles; automatic+manual SEO; social share/QR; author+platform tracking; template with optional sections; risk-based edits; approved profile may show empty catalog. Internal immutable Author ID proposed to retain legacy links and enforce isolation.

Acceptance overview: Slug and legacy links resolve correct Author ID; duplicate name cannot mix books; no other author's books; only approved public data, no KYC/contact; store remains if approved and empty; badge only by Admin; SEO/share/QR point to canonical route; unapproved store not public.

### UI-09 — Checkout & Payments
Separate step-by-step checkout; guest and account; verified email/phone adaptive; only necessary fields; Mobile Money only; Snippe primary, approved fallback only; auto network detection only when supported (if impossible block safely or seek decision); full summary; no promo codes; button amount; inline and durable order status; resume/retry/switch only after verified final failure; directly open reader after verified purchase; receipt in app and email where possible; adaptive notices; FAQ/order support; explicit consent; focused nav; consent-based tracking.

Acceptance overview: Guest and authenticated journeys succeed in sandbox; wrong price/provider callback cannot unlock; duplicate webhook creates one entitlement and ledger posting; pending/unknown blocks retry; verified failure safely permits retry; resume after reload/timeout; receipt and correct reader access; no real payment without explicit authorization.

### UI-10 — My Library
Hybrid personal library, switch grid/list; last book continue; page and percentage; cloud+local recovery; status filters, adaptive search and sort; reading card and adaptive CTA; download via menu only if permitted; offline via permitted downloaded PDF; bookmarks in reader only; no collections; archive retains access; purchase history account + link; book count; completion suggestion+manual confirmation; entitled update notifications; guest secure access and claim; guided empty state; bottom nav.

Acceptance overview: Only entitled books visible; no duplicate repurchase; resume progress across devices and offline conflict recovery; archive/unarchive retains entitlement; permitted download only; guest claim after proof; updates respect original purchase rights; private notes/progress not exposed.

### UI-11 — PDF Reader
Adaptive PDF Reader; vertical/horizontal, adaptive toolbar/fullscreen; light/sepia/dark/system surroundings; zoom controls, pinch, fit width; portrait/landscape; single/two-page desktop; page/percentage/bar; auto resume; author/PDF TOC; text search where supported; number/slider jump; named bookmarks, highlights on selectable text, private notes, device TTS when viable; download via menu; optional watermark; separate sample reader with buy CTA; progressive/fallback loading; reconnect/manual retry; completion/review/related; adaptive exit; extended accessibility. Preserve author content; no claim of perfect DRM.

Acceptance overview: Private PDF access checks all routes; signed expiry renews safely; no full PDF in sample requests; page controls work across devices; notes/bookmarks isolated; scanned PDF search/TTS gracefully unavailable; large PDF and network failure recover progress; download permission enforced; accessibility test and fallback.

### UI-12 — Login & Registration
Hybrid auth, unified account and entry; email/phone; Google when verified; optional password; adaptive verification and OTP; progressive profile; guest checkout; verified matching/manual purchase recovery; link only verified identities; invite-only authors with draft-limited onboarding and KYC pre-publish; last authorized workspace/switcher; adaptive return; self/support recovery; risk MFA (Admin and sensitive actions), adaptive sessions and full devices; explicit consent separate marketing; security notices; Swahili/English; account deletion self/support with governed record retention.

Acceptance overview: Verify signin/recovery/Google and phone/email ownership in available sandbox; invite token cannot be reused or escalate; KYC blocks publishing; user cannot self-assign role; linking/guest claiming requires proof; MFA protects Admin and sensitive actions; revoke sessions; deletion preserves necessary records and denies access.

### UI-13 — Author Dashboard
Adaptive author dashboard with collapsible grouped sidebar and mobile hybrid bottom+drawer; adaptive welcome/KPIs; date ranges; hideable wallet; revenue/sales chart; publishing and performance; quick actions, activity filters, action center, guided onboarding; rule-based recommendations then approved AI; store management; CRM and marketing overview; global+dashboard alerts; CSV/PDF if feasible; optional widgets; adaptive freshness; detailed financial status; guided empty; progressive loading; contextual support.

Acceptance overview: Author sees only own data; metrics reconcile to verified orders; date filters accurate; saldos available/pending/reserved separate from revenue; actions route to correct modules; KYC and approval state live; widgets cannot expose private data; usable on phone.

### UI-14 — Book Editor
Unified editor: progressive drafts; essential sections open/others accordion; autosave+manual save; side preview desktop/tab mobile; adaptive required fields; cover crop/resize non-destructive; optional gallery; validated/resumable PDF where viable; uploaded or generated sample; sanitized rich blocks and reorderable optional sales template; approved pricing/offers; category suggestions; automatic/manual SEO; editable slug with legacy mapping; author permissions within policy; live+final checklist; Admin review; versioned editing/risk rules; revision history/rollback; PDF replacement protects rights; archive preserves access; duplicate as new draft; local/server conflict recovery; section feedback; mobile sticky actions and help.

Acceptance overview: Create draft on phone; changing price/cover does not force PDF upload; save survives disconnect/conflict; upload validation + retry; generated sample cannot expose full PDF; preview matches actual template; approved version stays live until revision review; rollback verified, legacy links and existing entitlements preserved; cross-author edit denied.

### UI-15 — Sales Analytics
Adaptive BI; verified metrics/custom dates/comparisons; appropriate charts; ranking and per-book detail; eligible customer/traffic segmentation; direct funnel with optional preview paths; first/last touch marketing attribution, unknown if missing; UTM campaign manager; Meta Pixel/CAPI and Google Analytics/GSC gated; affiliate detail when enabled; manual/import ad cost; rule-based/approved AI; consent-based events; refunds separately plus finance; adaptive refresh; CSV/PDF; on-demand/scheduled reports; alerts; controlled CRM drill-down; guided missing data; mobile detail; metric definitions.

Acceptance overview: Verified order sums match ledger; duplicate events deduped; dates/timezone correct; no divide-by-zero or fabricated CAC/ROAS; unknown traffic not misattributed; consent blocks external events; separate author scopes; refunds visible separately; reports reproducible with filters and definitions.

### UI-16 — Wallet & Withdrawals
Adaptive wallet available first/expand other balances; hide/show; author minimum TSh 10,000, fee TSh 2,000, existing deduction method to verify; adaptive request; risk-based automatic payout; Mobile Money; single verified destination; re-verification, step-up by risk; on-demand; approved limits; searchable history/details/timeline; adaptive notices; receipt/download/email; reconcile before retries; hybrid reconciliation; reports; transaction support; guided empty; mobile adaptive. Preserve author 100% book price; affiliate funding not assumed.

Acceptance overview: Use sandbox to validate min, fee and both exact debit/net display after existing policy confirmed; concurrent requests cannot overdraw; reserve once; unknown outcomes cannot retry; terminal failure releases once; success verified; append-only ledger and reconciliation; destination change blocked until verified; no cross-author access; no live test without approval.

### UI-17 — CRM & Marketing
Connected CRM and growth modules; verified buyers + consented subscribers; adaptive profile and controlled contacts; automatic/custom segments, tags, private notes; aggregate export and controlled CSV; adaptive campaigns, UTM/direct links/QR; organic + gated channels; adaptive email, manual WhatsApp then gated API; manual/event workflows, risk approval; channel-specific consent/unsubscribe; eligible offers/bundles no promo codes; templates + approved AI; Meta/Google; ad spend tracking only; consent retargeting and adaptive frequency limits; reports/mobile/empty.

Acceptance overview: Author sees own authorized records only; channel consent enforced at send/export; unsubscribe suppresses future sends; duplicate event not double-send; UTM link works and no private data in URL; reports reconcile verified conversions; no ad spend or paid message without approval.

### UI-18 — Affiliate Dashboard
Separate affiliate workspace; Admin approval, guided onboarding; program/affiliate/book eligibility; eligible catalog; 10% existing rate; amount+rate; book/author/catalog link with approved attribution; social/QR; multiple campaigns; existing attribution/window pending audit; author assets/approved templates; adaptive analytics; separate immutable commission ledger; risk payout; existing affiliate fees/limits pending audit; private rank + opt-in leaderboard by verified sales; notices/training; fraud review/dispute; aggregates only; exports; mobile hybrid; disabled program read-only plus eligible payouts; guided empty. No recruitment commission.

Acceptance overview: Approval required; disabled program blocks new eligible referral without deleting earned rights; valid attribution one commission on verified order; duplicate callback dedup; no buyer PII; refunds compensating ledger entries; leaderboard opt-in; eligibility/fee/funding proven before enabling payouts; author 100% entitlement conserved.

### UI-19 — Admin Dashboard
Central Operations Center; adaptive nav; Super Admin initially, specialized roles by approval; granular RBAC; business/finance/ops/security overview; central approvals; full author/KYC and advanced book revisions; controlled users; finance and risk withdrawal operations; governed refund workflow; full affiliate/store management; ticketing; priority notices; full audit/security; controlled integrations with masked secrets; health monitoring; granular feature flags; safe backup/export/recovery; audited privacy access; reports; bounded rules then approved AI; sensitive risk approvals; scoped emergency controls; adaptive mobile; cost governed.

Acceptance overview: Permissions enforced by backend and tested across roles; approval actions auditable with reason; no arbitrary balance edits or mark-paid; refund and reconciliation state verified; secrets not rendered; backup restore trial separate; emergency stop scoped and reversible; cost controls prevent unapproved usage; dashboard status based on evidence.

### UI-20 — Mobile UX & Accessibility
Responsive web + optional PWA, native-ready (no native builds yet); mobile-first adaptive breakpoints/navigation by role; safe offline cache and draft/progress recovery, only permitted downloads; adaptive network, automatic + manual data saver; target 44×44 controls; scalable typography; light/dark/system; contrast testing, reduced motion; semantic screen reader and keyboard/focus/dialogs; adaptive forms, errors, skeletons, responsive data tables; full mobile checkout/editor/reader; lazy load/code split/asset budgets; Swahili default English choice; WCAG 2.2 AA target; Android/iPhone/tablet/desktop; automated+manual tests; screenshots+interactive preview+owner acceptance; complete isolated redesign before production.

Acceptance overview: At 320, 375, 390, 768, 1024 and 1440 CSS px (proposed test widths), no page-wide overflow except allowed document/table view; keyboard/focus/screen reader and zoom/reflow test; target 44px controls; contrast and reduced motion verified; PWA install only when supported; logout purges private caches; offline does not mark payments complete; manual low-speed journeys; target LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 under specified measurement conditions; record actual results, not assumed compliance.

## User journeys
- Guest: direct link or catalog → sample optional → checkout steps → verified payment → reader → secure claim/library; failure/pending tracked independently.
- Reader: login → library → resume → private reader → completion and optional review.
- Author: invite → verify account → limited draft → KYC → review → publish → share → analytics/CRM → wallet/payout.
- Affiliate: approval → eligible book → referral link → verified sale → commission → eligible withdrawal.
- Admin: authorized workspace → approvals/operations → audit → evidence-based action; risk approvals/step-up where needed.

## Open verification / decision gates
1. Actual code baseline, 117-item issues register and historical tests status must be reconciled at Phase 01; do not equate 405 choices with 405 bugs or features.
2. UI-01 option C and UI-02 A/B/C descriptions should be checked against original decision record if recovered; no conflicting new choices introduced.
3. Author slug internal ID mapping proposed; legacy redirects and conflicts test before changes.
4. Snippe and approved fallback capabilities, network auto-detection, KYC, email/SMS/OAuth/MFA, payout status and idempotency, fee deduction, affiliate funding/window/fees need real documentation and sandbox verification. No new provider selected.
5. PDF sample licensing, watermark policy, versions and offline protection; no guaranteed DRM.
6. Meta/Google/WhatsApp/email/AI costs, consent, scopes, per-author GSC visibility, export policy, bundles and offers without cart or promo codes need feasibility review. Do not activate unverified feature.
7. PWA compatibility, performance field data, WCAG manual checks, actual devices. No native apps before separate approval.
8. Exact component spacing, responsive widths, role nav placements, additional semantic tokens and detailed approval thresholds proposed for preview review, not final owner decisions.
