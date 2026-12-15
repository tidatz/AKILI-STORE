# AKILI STORE redesign — implementation checkpoint (2026-12-15)
Owner authorized phases 01–09, no production change or additional expenditure. This checkpoint is **not** complete acceptance.

Baseline: remote main `31e71f1ccef51fd3c6f00f33ba85965c718f184a`, tree `2ea0803566d53a796f6fa75644ac0733079186c5`. Local previous completion tree exactly matches remote main. Baseline npm tests 227/227. Existing 117-item master register is retained; no historical issue was reclassified as closed. UI-04 explicitly supersedes earlier issue #7 (carousel). All 405 raw UI decisions and 159 acceptance checks remain in the companion documents; passing regression tests do not establish their closure.

| UI | Evidence in this checkpoint | Open work / acceptance |
|---|---|---|
| 01 | Existing role-gated routes, guest public browse | Cross-role verified acceptance |
| 02 | Shared stylesheet: proposed approved palette, DM Sans, 10px controls, light/dark, focus, reduced motion | Browser visual and WCAG verification, token coverage |
| 03 | Mobile reader navigation, focused detail, separate affiliate nav, existing role checks | Full authorized role switcher, admin menu grouping, global scoped search |
| 04 | Homepage is now catalog with category chips, approved existing catalog and discovered author links; no carousel | Featured/personalization, all records beyond existing API cap |
| 05 | Instant normalized search, author/language/price max, query persistence, explicit load-more, result count | True infinite API paging, normalized categories, scroll restoration and device tests |
| 06 | Contained portrait cover, full title, plain author, category, price, primary action, conditional sample | Ratings/badges where verified, skeleton, browser alignment |
| 07 | Focused header, existing ownership, sticky buy, related author/category | Full rich blocks, FAQ, owned library action, adaptive sample, share SEO acceptance |
| 08 | Existing immutable ID public authors route and catalog isolation | Owner branding, slug canonical compatibility, QR, profile/SEO, author approvals |
| 09 | Existing staged checkout + required consent checkbox (UI only), unchanged provider path | Consent audit/persistence, isolated external sandbox, no real payment, fallback and phone/network verification |
| 10 | Existing entitled library + status filter and grid/list | Continue card, archive and history, sync, offline, guest recovery and accessibility |
| 11 | Existing protected PDF reader + bounded page jump and progress | Text layer, bookmarks, highlights, notes, TTS, offline, actual PDF device acceptance |
| 12 | Existing email login/recovery/Google conditional | Phone OTP, session devices, KYC, MFA, identity linking acceptance |
| 13 | Existing scoped author workspace and CSS baseline | Adaptive KPIs/date, hidden wallet, customization, report and action center |
| 14 | Existing editor, upload and versions preserved | Unified editor, autosave, revision review, cover editing, rollback, publish/KYC gate |
| 15 | Existing isolated sales summary tests and UI | Date range, attribution, conversion data, metrics, integration and reporting verification |
| 16 | Existing ledger and isolated reserve tests; no financial changes | Merchant sandbox, automated risk dispatch, reconciliation, withdrawal verification |
| 17 | Existing author sales/customer data and campaign capability | Full consented segmented CRM, marketing workflow, no paid integration |
| 18 | Separate affiliate navigation, existing affiliate application and ledger | Attribution, commission and payout policy verification, analytics, sharing/training |
| 19 | Existing admin workspace and financial report | Granular permissions, approvals, grouped nav, security and health acceptance |
| 20 | Responsive CSS, focus ring, reduced motion, mobile nav, mobile detail CTA | WCAG AA manual/automated, real devices, PWA offline and network performance |

## Verification
- 228/228 existing and amended Node tests passed (old carousel assertion intentionally replaced to reflect owner decision).
- npm run check passed; npm run build passed.
- Four isolated PGlite SQL fixture suites passed; no hosted migration executed.
- Headless Chromium launch failed: browser binary missing. No visual/device or live end-to-end evidence.
- Offline interactive preview generator uses actual frontend views with synthetic catalog and role fixtures. It hard-blocks network and form submissions via CSP and preview handlers; not evidence of real authentication, payments, reader PDF, or admin write operations. Owner can inspect via generated HTML (run `node scripts/redesign-preview.mjs /path/preview.html`).
- Vercel auto-deployment disabled for this named branch to avoid inherited live environment usage. No Vercel deployment, main merge, production configuration changes, secret retrieval, paid operation or real payment.
- Scope status: Phase 01 baseline-level audit, phases 02–04 + 08 partial code, Phases 05–07 existing features preserved + affiliate navigation, Phase 09 regressions and offline preview only. All outstanding acceptance items remain open. Do not promote this branch.
