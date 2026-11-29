import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeInitialRouteProgress,
  DELIVERY_ROUTE_SEGMENTS,
  extractShortDestinationLabel,
  getLiveDeliverySnapshot,
  sampleDeliveryRoute,
} from './deliveryTracking';

test('sampleDeliveryRoute matches start and end points and clamps out-of-range progress', () => {
  const start = sampleDeliveryRoute(0);
  const clampedLow = sampleDeliveryRoute(-0.5);
  assert.equal(start.x, DELIVERY_ROUTE_SEGMENTS[0].p0.x);
  assert.equal(start.y, DELIVERY_ROUTE_SEGMENTS[0].p0.y);
  assert.deepEqual(clampedLow, start);

  const end = sampleDeliveryRoute(1);
  const clampedHigh = sampleDeliveryRoute(1.8);
  const lastSeg = DELIVERY_ROUTE_SEGMENTS[DELIVERY_ROUTE_SEGMENTS.length - 1];
  assert.equal(end.x, lastSeg.p3.x);
  assert.equal(end.y, lastSeg.p3.y);
  assert.deepEqual(clampedHigh, end);

  const mid = sampleDeliveryRoute(0.5);
  assert.ok(mid.x > start.x && mid.x < end.x, 'Midpoint x must progress left-to-right');
  assert.ok(Math.abs(mid.headingDeg) <= 22, 'Bike banking tilt should stay within ±22°');
});

test('getLiveDeliverySnapshot decreases ETA and distance monotonically as bike advances', () => {
  const early = getLiveDeliverySnapshot(0.15);
  const mid = getLiveDeliverySnapshot(0.6);
  const near = getLiveDeliverySnapshot(0.92);

  assert.equal(early.percent, 15);
  assert.equal(mid.percent, 60);
  assert.equal(near.percent, 92);

  assert.ok(early.etaMinutes > mid.etaMinutes);
  assert.ok(mid.etaMinutes >= near.etaMinutes);
  assert.ok(early.remainingKm > mid.remainingKm);
  assert.ok(mid.remainingKm > near.remainingKm);
  assert.match(near.stageLabel, /Arriving/i);
});

test('extractShortDestinationLabel extracts clean locality from Indian address strings', () => {
  assert.equal(
    extractShortDestinationLabel('Flat 402, Green Park Residency, Indiranagar 100ft Road, Bengaluru 560038'),
    'Indiranagar 100ft Road'
  );
  assert.equal(extractShortDestinationLabel(''), 'Your Doorstep');
});

test('computeInitialRouteProgress returns deterministic active mid-route value', () => {
  const p1 = computeInitialRouteProgress('VD-2481');
  const p2 = computeInitialRouteProgress('VD-2481');
  assert.equal(p1, p2);
  assert.ok(p1 >= 0.18 && p1 <= 0.42);
});
