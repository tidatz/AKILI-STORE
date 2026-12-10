// An uncertain request retains its original identity. Only the server
// decides when that idempotency key is too old to use at the provider.
export const reuseCheckoutAttempt=(saved,fingerprint)=>typeof fingerprint==='string' && fingerprint.trim().length>0 && saved?.fingerprint===fingerprint?saved:null;
