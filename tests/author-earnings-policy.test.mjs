import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const migration = await readFile(new URL('../supabase/author_full_earnings.sql', import.meta.url), 'utf8');
const withdrawalMigration = await readFile(new URL('../supabase/migrations/20261208214240_author_withdrawal_minimum.sql', import.meta.url), 'utf8');
const api = await readFile(new URL('../netlify/marketplace.mjs', import.meta.url), 'utf8');
const ui = await readFile(new URL('../public/market.js', import.meta.url), 'utf8');

test('unattributed book payments credit 100% while affiliate sales split the actual sale price 90/10', () => {
  assert.match(migration, /values\s*\(o\.id,b\.author_id,'author',p_amount\)/i);
  assert.match(migration, /set author_percent=100/i);
  assert.match(migration, /author_adjustment/);
  assert.match(migration, /platform_adjustment/);
  assert.match(migration, /system_adjustment/);
  assert.match(api, /account=in\.\(author,author_adjustment,author_reversal\)/);
});

test('author withdrawal uses the approved TSh 10,000 minimum and preserves the included TSh 2,000 fee', () => {
  assert.match(withdrawalMigration, /'minimum := 2001;','minimum := 10000;'/);
  assert.match(migration, /fee := 2000;/i);
  assert.match(api, /AUTHOR_WITHDRAWAL_MIN_TZS=10000, AUTHOR_WITHDRAWAL_FEE_TZS=2000/);
  assert.match(ui, /imejumuishwa kwenye kiasi unachoomba/);
  assert.match(ui, /min="\$\{minimum\}"/);
});

test('author dashboard distinguishes actual author earnings from gross sale value', () => {
  assert.match(ui, /Mapato yangu/);
  assert.doesNotMatch(ui, /Mapato yangu \(100%\)/);
  assert.match(ui, /100% ya mauzo yasiyo na affiliate/);
  assert.match(ui, /Unapata 90% ya bei ya mauzo yaliyotokana na affiliate/);
});
