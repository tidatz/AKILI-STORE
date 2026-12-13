# Withdrawal reservation: review-only evidence

Both author and active affiliate request forms supply one operation ID per open form. The backend passes the normalized amount and destination and the authenticated account to a service-only RPC. It takes the established per-account reserve lock and reuses the same reservation for an identical operation. A changed source, amount or destination is not a replay. The reserve, operation binding and audit row commit or roll back together. The original calculation, status accounting, TSh 10,000 author minimum and TSh 2,000 fee included in the gross amount stay unchanged.

- Isolated PGlite verifies the migration guard, service-only privileges, identical author and affiliate retries, account binding, changed amount/destination rejection, one audit per reservation, and rollback if audit insertion fails. It also confirms that a synthetic `declined` record frees its reserve for a **new** operation but never recreates the original one.
- The Node adapter verifies the author minimum, missing operation ID, repeated calls with the same operation, and authenticated actor/source binding.
- This does not deduplicate different IDs across reopened forms, tabs or devices. It does not prove parallel multi-connection behavior, external payout idempotency, merchant API eligibility, or terminal-provider failure classification. There is no provider send or automatic release in this change. A transport timeout is not a definitive provider failure.
- No migration, deployment, real account test, or fund transfer is part of this review.
