import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLiveAppLink,
  mergeCartItems,
  parseGitHubRepoUrl,
  parseInitialViewFromSearch,
} from './appSync';
import { SEED_PRODUCTS } from '../data/seedCatalog';

test('parseGitHubRepoUrl normalizes full URLs, shorthand owner/repo, and rejects non-GitHub URLs', () => {
  const full = parseGitHubRepoUrl('https://github.com/voicedost/grocery-ai.git');
  assert.equal(full.valid, true);
  assert.equal(full.fullName, 'voicedost/grocery-ai');
  assert.equal(full.url, 'https://github.com/voicedost/grocery-ai');
  assert.equal(full.cloneCommand, 'git clone https://github.com/voicedost/grocery-ai.git');

  const short = parseGitHubRepoUrl('aarav-dev/voice-dost-app');
  assert.equal(short.valid, true);
  assert.equal(short.url, 'https://github.com/aarav-dev/voice-dost-app');

  const invalidHost = parseGitHubRepoUrl('https://gitlab.com/user/repo');
  assert.equal(invalidHost.valid, false);
  assert.match(invalidHost.error || '', /github\.com/i);

  const missingRepo = parseGitHubRepoUrl('https://github.com/only-owner');
  assert.equal(missingRepo.valid, false);
});

test('buildLiveAppLink and parseInitialViewFromSearch round-trip deep link views cleanly', () => {
  assert.equal(buildLiveAppLink('https://voicedost.web.app/', 'shop'), 'https://voicedost.web.app');
  assert.equal(
    buildLiveAppLink('https://voicedost.web.app/', 'voice'),
    'https://voicedost.web.app/?view=voice'
  );
  assert.equal(
    buildLiveAppLink('https://voicedost.web.app', 'account'),
    'https://voicedost.web.app/?view=account'
  );

  assert.equal(parseInitialViewFromSearch('?view=voice'), 'voice');
  assert.equal(parseInitialViewFromSearch('?view=account'), 'account');
  assert.equal(parseInitialViewFromSearch('?view=unknown'), null);
});

test('mergeCartItems combines local and cloud carts without losing items or exceeding stock', () => {
  const p1 = SEED_PRODUCTS[0];
  const p2 = SEED_PRODUCTS[1];
  const p3 = SEED_PRODUCTS[2];

  const merged = mergeCartItems(
    [
      { product: p1, quantity: 3 },
      { product: p2, quantity: 1 },
    ],
    [
      { product: p1, quantity: 1 },
      { product: p3, quantity: 2 },
    ]
  );

  assert.equal(merged.length, 3);
  const byId = new Map(merged.map((item) => [item.product.id, item.quantity]));
  assert.equal(byId.get(p1.id), 3);
  assert.equal(byId.get(p2.id), 1);
  assert.equal(byId.get(p3.id), 2);
});
