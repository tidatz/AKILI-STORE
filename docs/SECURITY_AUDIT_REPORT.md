# AKILI STORE — Security audit, Phase 0 / P0

Live schema-only checks: RLS enabled on ebook_books, ebook_orders, ebook_payments, akili_entitlements, akili_ledger, akili_profiles and akili_withdrawals. Full PDF, preview and reader-cache buckets are private; cover assets bucket is public by design. These checks do not establish effective policy coverage or prove every object is in the correct bucket. Withdrawal RPC denied EXECUTE to anon and authenticated roles.

Local fixtures: reject non-owner file operations before storage, reject a paid order tied to another title when validating reader access, retain protected reading for prior buyers after archive. Server-author pages expose public fields only and never guess a profile from an ambiguous alias. The existing author UUID becomes public via canonical links; it is not authorization. No raw buyer PDFs made public.

Open verification: RLS/grants across all role and storage operations, suspended account behavior, sandbox smoke using synthetic accounts, exact release dependency scan and hosted headers/observability, CRM consent and export controls. No claim of zero production vulnerabilities.
