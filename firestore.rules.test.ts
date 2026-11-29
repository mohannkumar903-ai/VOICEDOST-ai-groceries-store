import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesContent = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules includes default-deny safety net and version 2', () => {
  assert.match(rulesContent, /rules_version\s*=\s*'2';/);
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('all collections in firebase-blueprint.json have explicit match blocks', () => {
  const expectedMatches = [
    'match /products/{productId}',
    'match /users/{userId}',
    'match /addresses/{addressId}',
    'match /wishlist/{productId}',
    'match /loyaltyTransactions/{txId}',
    'match /vouchers/{voucherId}',
    'match /syncState/{stateId}',
    'match /orders/{orderId}',
    'match /admins/{adminUid}',
  ];
  for (const m of expectedMatches) {
    assert.ok(rulesContent.includes(m), `Missing match block: ${m}`);
  }
  assert.ok(Object.keys(blueprint.firestore).length >= 9);
});

test('admin checks enforce email_verified == true and prevent email spoofing', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rulesContent, /isBootstrappedAdmin\(\)/);
  assert.match(rulesContent, /isVerifiedUser\(\)\s*&&\s*request\.auth\.token\.email\s*==/);
});

test('no blanket signed-in list queries and no get/exists inside allow list', () => {
  const listLines = rulesContent.split('\n').filter((line) => line.trim().startsWith('allow list:'));
  for (const line of listLines) {
    assert.doesNotMatch(line, /allow list:\s*if\s+isSignedIn\(\);/);
    assert.doesNotMatch(line, /\bget\(/);
    assert.doesNotMatch(line, /\bexists\(/);
  }
});

test('Dirty Dozen protections: validation helpers, Master Gate, Terminal State Locking, and request.time', () => {
  assert.match(rulesContent, /function isValidProduct\(data, productId\)/);
  assert.match(rulesContent, /function isValidUserProfile\(data, userId\)/);
  assert.match(rulesContent, /function isValidAddress\(data, userId, addressId\)/);
  assert.match(rulesContent, /function isValidWishlistItem\(data, userId, productId\)/);
  assert.match(rulesContent, /function isValidLoyaltyTransaction\(data, userId, txId\)/);
  assert.match(rulesContent, /function isValidLoyaltyVoucher\(data, userId, voucherId\)/);
  assert.match(rulesContent, /function isValidSyncState\(data, userId, stateId\)/);
  assert.match(rulesContent, /function isValidOrder\(data, orderId\)/);
  assert.match(rulesContent, /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/);
  assert.match(rulesContent, /existing\(\)\.deliveryStatus\s*==\s*'Placed'/);
  assert.match(rulesContent, /existing\(\)\.status\s*==\s*'active'/);
  assert.match(rulesContent, /incoming\(\)\.createdAt\s*==\s*request\.time/);
  assert.match(rulesContent, /incoming\(\)\.updatedAt\s*==\s*request\.time/);
  assert.ok(rulesContent.includes("'Processing'"), 'firestore.rules must allow Processing deliveryStatus');
  assert.ok(
    blueprint.entities.Order.properties.deliveryStatus.enum.includes('Processing'),
    'firebase-blueprint.json must include Processing deliveryStatus'
  );
});
