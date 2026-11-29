export interface Point2D {
  x: number;
  y: number;
}

export interface CubicSegment {
  p0: Point2D;
  p1: Point2D;
  p2: Point2D;
  p3: Point2D;
}

export interface RouteSample {
  x: number;
  y: number;
  headingDeg: number;
  progress: number;
}

export interface LiveDeliverySnapshot {
  progress: number;
  percent: number;
  etaMinutes: number;
  remainingKm: number;
  stageLabel: string;
  riderNote: string;
}

// Multi-segment city street route inside a 640x240 SVG coordinate space
// Runs smoothly from VOICE DOST Express Hub (left) through two urban intersections to Customer Doorstep (right)
export const DELIVERY_ROUTE_SEGMENTS: readonly CubicSegment[] = [
  {
    p0: { x: 64, y: 174 },
    p1: { x: 132, y: 174 },
    p2: { x: 158, y: 88 },
    p3: { x: 244, y: 92 },
  },
  {
    p0: { x: 244, y: 92 },
    p1: { x: 326, y: 96 },
    p2: { x: 344, y: 162 },
    p3: { x: 428, y: 150 },
  },
  {
    p0: { x: 428, y: 150 },
    p1: { x: 492, y: 140 },
    p2: { x: 516, y: 74 },
    p3: { x: 576, y: 74 },
  },
];

export const DELIVERY_ROUTE_SVG_PATH =
  'M 64 174 C 132 174, 158 88, 244 92 C 326 96, 344 162, 428 150 C 492 140, 516 74, 576 74';

export const ROUTE_WAYPOINTS = {
  hub: { x: 64, y: 174, label: 'VOICE DOST Hub' },
  checkpointA: { x: 244, y: 92, label: '100ft Main Rd' },
  checkpointB: { x: 428, y: 150, label: 'Park Circle' },
  destination: { x: 576, y: 74, label: 'Your Doorstep' },
} as const;

export function clampProgress(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function evalCubic(seg: CubicSegment, t: number): Point2D {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  return {
    x: uuu * seg.p0.x + 3 * uu * t * seg.p1.x + 3 * u * tt * seg.p2.x + ttt * seg.p3.x,
    y: uuu * seg.p0.y + 3 * uu * t * seg.p1.y + 3 * u * tt * seg.p2.y + ttt * seg.p3.y,
  };
}

function evalCubicDerivative(seg: CubicSegment, t: number): Point2D {
  const u = 1 - t;
  return {
    x:
      3 * u * u * (seg.p1.x - seg.p0.x) +
      6 * u * t * (seg.p2.x - seg.p1.x) +
      3 * t * t * (seg.p3.x - seg.p2.x),
    y:
      3 * u * u * (seg.p1.y - seg.p0.y) +
      6 * u * t * (seg.p2.y - seg.p1.y) +
      3 * t * t * (seg.p3.y - seg.p2.y),
  };
}

/**
 * Samples the exact position and road heading angle along the 3-segment delivery path.
 */
export function sampleDeliveryRoute(rawProgress: number): RouteSample {
  const progress = clampProgress(rawProgress);
  const segCount = DELIVERY_ROUTE_SEGMENTS.length;
  const scaled = progress * segCount;
  const segIndex = Math.min(segCount - 1, Math.floor(scaled));
  const localT = progress >= 1 ? 1 : scaled - segIndex;
  const segment = DELIVERY_ROUTE_SEGMENTS[segIndex];

  const pos = evalCubic(segment, localT);
  const deriv = evalCubicDerivative(segment, localT);
  // Clamp slight banking tilt so the bike stays naturally upright while leaning into turns
  const rawAngleDeg = (Math.atan2(deriv.y, deriv.x) * 180) / Math.PI;
  const headingDeg = Math.max(-22, Math.min(22, Number((rawAngleDeg * 0.45).toFixed(1))));

  return {
    x: Number(pos.x.toFixed(2)),
    y: Number(pos.y.toFixed(2)),
    headingDeg,
    progress,
  };
}

/**
 * Computes realistic live ETA, remaining km, and Indian delivery milestone labels from route progress.
 */
export function getLiveDeliverySnapshot(rawProgress: number): LiveDeliverySnapshot {
  const progress = clampProgress(rawProgress);
  const percent = Math.round(progress * 100);
  const totalKm = 2.6;
  const remainingKm = Number(Math.max(0.1, totalKm * (1 - progress)).toFixed(1));
  const etaMinutes = Math.max(1, Math.ceil((1 - progress) * 10));

  let stageLabel = 'Rider departed VOICE DOST Hub';
  let riderNote = 'Fresh groceries packed in insulated cold-chain bag';

  if (progress >= 0.85) {
    stageLabel = 'Arriving at your doorstep';
    riderNote = 'Delivery partner is on your street — keep phone handy';
  } else if (progress >= 0.55) {
    stageLabel = 'Entering your neighbourhood';
    riderNote = 'Crossing Park Circle junction on express bike lane';
  } else if (progress >= 0.25) {
    stageLabel = 'On the way via main avenue';
    riderNote = 'Moving smoothly with live GPS route sync';
  }

  return {
    progress,
    percent,
    etaMinutes,
    remainingKm,
    stageLabel,
    riderNote,
  };
}

/**
 * Extracts a short, readable locality label from a full Indian delivery address.
 */
export function extractShortDestinationLabel(address: string): string {
  const cleaned = (address || '').trim();
  if (!cleaned) return 'Your Doorstep';
  const parts = cleaned
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const candidate = parts[parts.length - 2];
    return candidate.length > 26 ? `${candidate.slice(0, 24)}…` : candidate;
  }
  return cleaned.length > 26 ? `${cleaned.slice(0, 24)}…` : cleaned;
}

/**
 * Computes a deterministic starting progress (0.18..0.42) per order ID so each live order looks active immediately.
 */
export function computeInitialRouteProgress(orderId: string): number {
  let hash = 0;
  for (let i = 0; i < orderId.length; i += 1) {
    hash = (hash * 31 + orderId.charCodeAt(i)) % 1000;
  }
  const offset = (hash % 25) / 100; // 0.00..0.24
  return Number((0.18 + offset).toFixed(2));
}
