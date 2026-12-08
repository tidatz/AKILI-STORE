# Author storefront | review-only change

Baseline: `dcff48022b02e0be68979e3b48db789122f38a93`. Origin PR #17 (`b401ff7b2997f3f785017855f6ae5c0a92129bed)) changed only the old frontend slug normalization. It is superseded for new links by stable identity routing; both the intended and actually generated historic slug forms are tested.

| Original issues | Local implementation / verification |
|---|---|
| 1, 2, 4 | Book links use the existing `ebook_books.author_id` UUID in `/authors/id/<id>`. Requests resolve the exact public account and fetch its published books only. The author endpoint allowlists display name and bio, never selects email/phone, and never returns file paths or credentials. Role and account state gate profile visibility. Published books with no author binding render the credit without a guessed link. |
| 3 | A legacy path matches both the historic published-book credit and author display name. More than one matching UUID is rejected, not redirected. A unique current alias gets a temporary, noncached redirect to the stable path; missing aliases have a branded 404, and ambiguous aliases return 409. |
| 83, 86 | Server-side author HTML with one canonical URL, public author metadata (including a ProfilePage record), links from server book/catalog routes, and noindex for missing and ambiguous author pages. Production crawler/index status is not verified. |
| 111 | Examined the exact PR head and verified the one-line regex alone cannot repair disconnected titles, namesakes or varied book credits. |

## Gates and limitations
- No database migration or live account alteration. The existing author UUID becomes a public identifier in URLs, not an authorization credential. It is never used to grant data access. If policy forbids exposing Auth UUIDs, stop before deployment and switch to a migrated, distinct public UUID mapping; do not change identity design silently.
- Public book credits map exactly to existing title ownership. A missing or wrong catalog binding needs owner-verified catalog correction; the patch cannot infer the correct owner from a name or merge accounts.
- Legacy matching can only use currently stored profile names and published credits. Previous names absent from both stores are not recoverable. A future alias table would preserve explicit historical aliases. Legacy matching declines to guess after 2,000 profiles or 2,000 books; stable URL lookup never scans them. The existing 250-book author storefront display limit is unchanged.
- Before approving release, open each **currently published** book on an isolated Vercel preview with sanitized data. Compare the stable destination and visible title set, include namesakes and a divergent display-name/book-credit case, plus mobile widths, redirects, status codes and crawler metadata. Any live author binding corrections need verification and approval. A passing code test is not a live catalog audit.
- Rollback if required: redeploy the previously approved Vercel commit, reverting routes, API and links together. No data rollback is needed. New stable links do not have a route on older builds; if any were circulated, consider an approved forward repair.
