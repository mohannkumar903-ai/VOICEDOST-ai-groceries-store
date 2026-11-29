import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createTemporaryTrackingLink,
  DEFAULT_TRACKING_LINK_TTL_MS,
  formatRemainingLinkTime,
  parseTemporaryTrackingLink,
  shareOrderTrackingViaBrowser,
} from './orderTrackingLink';

test('createTemporaryTrackingLink creates a valid 24h deep link with crypto token', () => {
  const now = 1_800_000_000_000;
  const generated = createTemporaryTrackingLink('https://voicedost.example.com/', 'ORD-9042', {
    nowMs: now,
  });

  assert.equal(generated.orderId, 'ORD-9042');
  assert.equal(generated.expiresAt, now + DEFAULT_TRACKING_LINK_TTL_MS);
  assert.match(generated.token, /^[a-f0-9]{16}$/);

  const parsedUrl = new URL(generated.url);
  assert.equal(parsedUrl.origin, 'https://voicedost.example.com');
  assert.equal(parsedUrl.searchParams.get('view'), 'account');
  assert.equal(parsedUrl.searchParams.get('trackOrder'), 'ORD-9042');
  assert.equal(parsedUrl.searchParams.get('exp'), String(now + DEFAULT_TRACKING_LINK_TTL_MS));
  assert.equal(parsedUrl.searchParams.get('tk'), generated.token);
});

test('parseTemporaryTrackingLink distinguishes active, expired, invalid, and absent links', () => {
  const now = 1_800_000_000_000;
  const generated = createTemporaryTrackingLink('http://localhost:3000', 'ORD-8821', {
    nowMs: now,
    ttlMs: 30 * 60 * 1000,
    token: 'a1b2c3d4e5f60708',
  });
  const query = new URL(generated.url).search;

  // Active link
  const active = parseTemporaryTrackingLink(query, now + 5 * 60 * 1000);
  assert.ok(active);
  assert.equal(active.status, 'active');
  assert.equal(active.orderId, 'ORD-8821');
  assert.equal(active.token, 'a1b2c3d4e5f60708');

  // Expired link
  const expired = parseTemporaryTrackingLink(query, now + 31 * 60 * 1000);
  assert.ok(expired);
  assert.equal(expired.status, 'expired');
  assert.equal(expired.orderId, 'ORD-8821');

  // Invalid / tampered token
  const invalid = parseTemporaryTrackingLink('?view=account&trackOrder=ORD-8821&exp=9999999999999&tk=bad', now);
  assert.ok(invalid);
  assert.equal(invalid.status, 'invalid');

  // Absent parameter
  assert.equal(parseTemporaryTrackingLink('?view=account', now), null);
});

test('formatRemainingLinkTime formats hours, minutes, sub-minute, and expired durations', () => {
  const now = 1_800_000_000_000;
  assert.equal(formatRemainingLinkTime(now - 1000, now), 'Expired');
  assert.equal(formatRemainingLinkTime(now + 30_000, now), '< 1m');
  assert.equal(formatRemainingLinkTime(now + 45 * 60_000, now), '45m');
  assert.equal(formatRemainingLinkTime(now + 24 * 60 * 60_000, now), '24h');
  assert.equal(formatRemainingLinkTime(now + (3 * 60 + 25) * 60_000, now), '3h 25m');
});

test('shareOrderTrackingViaBrowser uses Web Share API when available and falls back to Clipboard API', async () => {
  let sharedUrl = '';
  const viaShare = await shareOrderTrackingViaBrowser(
    { title: 'Track Order', text: 'Track my order', url: 'https://app.test/?trackOrder=ORD-1' },
    {
      share: async (data) => {
        sharedUrl = data?.url || '';
      },
    }
  );
  assert.deepEqual(viaShare, { method: 'web-share', status: 'shared' });
  assert.equal(sharedUrl, 'https://app.test/?trackOrder=ORD-1');

  const cancelled = await shareOrderTrackingViaBrowser(
    { title: 'Track Order', text: 'Track my order', url: 'https://app.test/?trackOrder=ORD-1' },
    {
      share: async () => {
        const err = new Error('User cancelled');
        err.name = 'AbortError';
        throw err;
      },
    }
  );
  assert.deepEqual(cancelled, { method: 'web-share', status: 'cancelled' });

  let copiedUrl = '';
  const viaClipboard = await shareOrderTrackingViaBrowser(
    { title: 'Track Order', text: 'Track my order', url: 'https://app.test/?trackOrder=ORD-2' },
    {
      clipboard: {
        writeText: async (text: string) => {
          copiedUrl = text;
        },
      } as Navigator['clipboard'],
    }
  );
  assert.deepEqual(viaClipboard, { method: 'clipboard', status: 'copied' });
  assert.equal(copiedUrl, 'https://app.test/?trackOrder=ORD-2');

  const manual = await shareOrderTrackingViaBrowser(
    { title: 'Track Order', text: 'Track my order', url: 'https://app.test/?trackOrder=ORD-3' },
    {}
  );
  assert.deepEqual(manual, { method: 'manual', status: 'generated' });
});
