// An uncertain request retains its original identity. Only the server
// decides when that idempotency key is too old to use at the provider.
export const reuseCheckoutAttempt=(saved,fingerprint)=>saved?.fingerprint===fingerprint?saved:null;
