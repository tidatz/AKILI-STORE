# Missing Snippe reference: read-only review
This procedure does not connect to Snippe or change an order. A suggestion from the offline matcher is not an entitlement, settlement, or permission to retry a charge.

1. Start with the existing admin reconciliation queue's `missing_reference` issues. The scope is older production orders without a local payment row; verification-test rows are excluded by the queue.
2. Only with separate merchant access and approval, confirm the account is the one that created the AKILI payments. Use Snippe's documented [List Payments](https://docs.snippe.sh/docs/2026-01-25/payments#list-payments) read-only endpoint. Retain at most three pages of 100 rows per snapshot. Restrict the input to `metadata.order_id`, `amount.value`, `amount.currency`, `reference`, and `status`; do not export customer objects, credentials, or raw records to issues, logs, or GitHub.
3. Run the offline matcher on the queue issue and reduced rows. No or inexact match, multiple matches (including repeated rows across pages), reused references, and amount/currency mismatches stay unresolved. A candidate should be rechecked independently in the correct merchant account against the authoritative transaction (including dates and the exact amount). If pagination cannot cover the relevant period, the review is incomplete even if one candidate is found.
4. Keep aggregate counts by provider-reported state (completed, terminal non-success, pending), mismatch, ambiguous, or unmatched. Never infer expiration from time alone or submit a new charge or backfill from this review. Settlement/repair is separately scoped and not performed by this helper.

Exercise the synthetic path with `node --test tests/snippe-missing-reference-review.test.mjs`.
