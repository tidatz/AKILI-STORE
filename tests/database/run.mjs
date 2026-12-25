import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const modulePath=fileURLToPath(import.meta.resolve('@electric-sql/pglite'));
const fixtures=[
  'payment-settlement.mjs',
  'withdrawal-minimum.mjs',
  'admin-author-balance.mjs',
  'withdrawal-reservation.mjs',
  'payout-pilot.mjs',
];

// Each existing fixture creates and closes its own in-memory database. No
// hosted URL, production account or provider credential is required.
for(const name of fixtures){
  console.log('Synthetic SQL fixture: '+name);
  const result=spawnSync(process.execPath,[fileURLToPath(new URL(name,import.meta.url))],{
    env:{...process.env,PGLITE_MODULE:modulePath},
    stdio:'inherit',
    timeout:120000,
  });
  if(result.error){
    console.error('Fixture process failed: '+result.error.message);
    process.exit(1);
  }
  if(result.status!==0){
    console.error('Fixture did not pass: '+name+(result.signal?' ('+result.signal+')':''));
    process.exit(result.status||1);
  }
}
console.log('Passed '+fixtures.length+' isolated SQL fixtures. Full migration-chain and hosted/provider acceptance are separate release gates.');
