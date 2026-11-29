import { useEffect, useMemo, useRef, useState } from 'react';
import { Bike, Clock, Pause, Play, RotateCcw } from 'lucide-react';
import { Order } from '../types';
import {
  computeInitialRouteProgress,
  DELIVERY_ROUTE_SVG_PATH,
  extractShortDestinationLabel,
  getLiveDeliverySnapshot,
  ROUTE_WAYPOINTS,
  sampleDeliveryRoute,
} from '../utils/deliveryTracking';

interface LiveDeliveryMapTrackerProps {
  order: Order;
}

const DELIVERY_PARTNERS = [
  { name: 'Rohan Kumar', vehicle: 'EV Express Bike · KA-01-VD-4821' },
  { name: 'Vikram Singh', vehicle: 'EV Express Bike · KA-03-VD-7194' },
  { name: 'Arjun Nair', vehicle: 'EV Express Bike · MH-02-VD-3056' },
];

export function LiveDeliveryMapTracker({ order }: LiveDeliveryMapTrackerProps) {
  const initialProgress = useMemo(() => computeInitialRouteProgress(order.id), [order.id]);
  const [progress, setProgress] = useState<number>(initialProgress);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);
  const [pathLength, setPathLength] = useState<number>(640);
  const routePathRef = useRef<SVGPathElement | null>(null);

  const partner = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < order.id.length; i += 1) sum += order.id.charCodeAt(i);
    return DELIVERY_PARTNERS[sum % DELIVERY_PARTNERS.length];
  }, [order.id]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (ev: MediaQueryListEvent) => setPrefersReducedMotion(ev.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    if (routePathRef.current) {
      const measured = routePathRef.current.getTotalLength();
      if (Number.isFinite(measured) && measured > 0) {
        setPathLength(measured);
      }
    }
  }, []);

  // Smooth live route updates (advances smoothly along the road path and gently loops on arrival)
  useEffect(() => {
    if (!isPlaying || prefersReducedMotion) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dtSec = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      // Advances ~3.2% of route per second for clear, calm real-time motion
      setProgress((prev) => {
        const next = prev + dtSec * 0.032;
        return next >= 0.98 ? 0.08 : next;
      });
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, prefersReducedMotion]);

  const [routeMetrics, setRouteMetrics] = useState<{ x: number; y: number; headingDeg: number } | null>(
    null
  );

  useEffect(() => {
    const pathEl = routePathRef.current;
    if (!pathEl) return;
    const total = pathEl.getTotalLength();
    if (!Number.isFinite(total) || total <= 0) return;
    if (Math.abs(total - pathLength) > 0.5) {
      setPathLength(total);
    }
    const dist = Math.max(0, Math.min(total, progress * total));
    const pt = pathEl.getPointAtLength(dist);
    const ahead = pathEl.getPointAtLength(Math.min(total, dist + 4));
    const rawAngleDeg = (Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180) / Math.PI;
    const headingDeg = Math.max(-22, Math.min(22, Number((rawAngleDeg * 0.45).toFixed(1))));
    setRouteMetrics({
      x: Number(pt.x.toFixed(2)),
      y: Number(pt.y.toFixed(2)),
      headingDeg,
    });
  }, [progress, pathLength]);

  const fallbackSample = useMemo(() => sampleDeliveryRoute(progress), [progress]);
  const bikeX = routeMetrics?.x ?? fallbackSample.x;
  const bikeY = routeMetrics?.y ?? fallbackSample.y;
  const bikeHeading = routeMetrics?.headingDeg ?? fallbackSample.headingDeg;

  const snapshot = useMemo(() => getLiveDeliverySnapshot(progress), [progress]);
  const shortDestination = useMemo(
    () => extractShortDestinationLabel(order.deliveryAddress),
    [order.deliveryAddress]
  );

  // Align SVG stroke progress accurately with exact arc-length bike point
  const dashOffset = Math.max(0, pathLength * (1 - snapshot.progress));

  return (
    <div
      data-testid={`live-delivery-map-${order.id}`}
      data-progress={snapshot.percent}
      className="rounded-xl border border-[#CFE6D8] bg-[#F4FAF6] overflow-hidden"
    >
      {/* Top Telemetry Strip */}
      <div className="px-4 py-3 bg-white border-b border-[#DCEEE3] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#115E38] text-white flex items-center justify-center shrink-0">
            <Bike className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#115E38]">
              <span>Live Bike Route</span>
              <span aria-hidden="true" className="text-[#8BA396]">
                ·
              </span>
              <span className="tabular-nums text-[#0B3D24]" data-testid={`live-eta-${order.id}`}>
                Arriving in {snapshot.etaMinutes} min
              </span>
            </div>
            <p className="text-sm font-semibold text-[#111814] truncate">{snapshot.stageLabel}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className="text-xs font-medium text-[#526058] tabular-nums mr-1"
            data-testid={`live-distance-${order.id}`}
          >
            {snapshot.remainingKm} km away · {snapshot.percent}%
          </span>
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause live tracking animation' : 'Resume live tracking animation'}
            className="h-8 px-2.5 rounded-lg border border-neutral-200 bg-[#F7F9F7] hover:bg-[#EBF5EF] hover:border-[#115E38] text-xs font-medium text-[#111814] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
                Resume
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setProgress(0.05);
              setIsPlaying(true);
            }}
            aria-label="Replay delivery route animation"
            className="h-8 px-2.5 rounded-lg border border-neutral-200 bg-white hover:bg-[#EBF5EF] hover:border-[#115E38] text-xs font-medium text-[#526058] hover:text-[#111814] inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Replay
          </button>
        </div>
      </div>

      {/* Animated Neighborhood Route Map Canvas */}
      <div className="relative w-full bg-[#ECF4EE] overflow-hidden">
        <svg
          viewBox="-140 0 920 236"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label={`Live map route showing delivery bike ${snapshot.percent}% on the way to ${shortDestination}, arriving in ${snapshot.etaMinutes} minutes`}
          className="w-full h-48 sm:h-56 block select-none"
        >
          <defs>
            <linearGradient id={`route-grad-${order.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0B3D24" />
              <stop offset="55%" stopColor="#115E38" />
              <stop offset="100%" stopColor="#16A34A" />
            </linearGradient>
            <filter id={`bike-shadow-${order.id}`} x="-35%" y="-35%" width="170%" height="170%">
              <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0B3D24" floodOpacity="0.28" />
            </filter>
          </defs>

          {/* Edge-to-edge Stylized Indian City Blocks & Green Parks */}
          <rect x="-140" y="0" width="920" height="236" fill="#ECF4EE" />

          {/* Urban green park zones */}
          <rect x="-120" y="18" width="110" height="58" rx="12" fill="#DCEFE0" />
          <rect x="18" y="16" width="116" height="50" rx="12" fill="#D9ECD9" />
          <rect x="268" y="12" width="114" height="44" rx="12" fill="#D9ECD9" />
          <rect x="466" y="162" width="150" height="56" rx="12" fill="#D9ECD9" />
          <rect x="646" y="20" width="112" height="64" rx="12" fill="#DCEFE0" />
          <rect x="164" y="172" width="136" height="46" rx="10" fill="#E1EFE5" />

          {/* Subtle city block footprints */}
          <rect x="-112" y="102" width="94" height="46" rx="8" fill="#E3ECE6" />
          <rect x="-100" y="172" width="84" height="44" rx="8" fill="#E3ECE6" />
          <rect x="164" y="18" width="84" height="40" rx="8" fill="#E3ECE6" />
          <rect x="404" y="18" width="90" height="40" rx="8" fill="#E3ECE6" />
          <rect x="30" y="96" width="76" height="36" rx="8" fill="#E3ECE6" />
          <rect x="334" y="178" width="108" height="38" rx="8" fill="#E3ECE6" />
          <rect x="652" y="114" width="104" height="44" rx="8" fill="#E3ECE6" />
          <rect x="646" y="174" width="112" height="44" rx="8" fill="#E3ECE6" />

          {/* Full-width background neighborhood road grid */}
          <g stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" opacity="0.9">
            <line x1="-140" y1="74" x2="780" y2="74" />
            <line x1="-140" y1="154" x2="780" y2="154" />
            <line x1="-8" y1="0" x2="-8" y2="236" />
            <line x1="152" y1="0" x2="152" y2="236" />
            <line x1="330" y1="0" x2="330" y2="236" />
            <line x1="506" y1="0" x2="506" y2="236" />
            <line x1="636" y1="0" x2="636" y2="236" />
          </g>

          {/* Clean, non-overlapping street & park labels */}
          <g fill="#5F7568" fontSize="9.5" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="600">
            <text x="168" y="42">100ft Main Road</text>
            <text x="352" y="201">Park Circle</text>
            <text x="514" y="194">Green Park</text>
          </g>

          {/* Outer Road Casing along Active Delivery Route */}
          <path
            d={DELIVERY_ROUTE_SVG_PATH}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Upcoming Route Path (Dashed Light Emerald) */}
          <path
            ref={routePathRef}
            d={DELIVERY_ROUTE_SVG_PATH}
            fill="none"
            stroke="#B6DFC6"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeDasharray="8 8"
          />

          {/* Live-Updating Completed Route Trail */}
          <path
            d={DELIVERY_ROUTE_SVG_PATH}
            fill="none"
            stroke={`url(#route-grad-${order.id})`}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={pathLength}
            strokeDashoffset={dashOffset}
          />

          {/* Intermediate Road Waypoint Dots */}
          <circle
            cx={ROUTE_WAYPOINTS.checkpointA.x}
            cy={ROUTE_WAYPOINTS.checkpointA.y}
            r="5"
            fill={snapshot.progress >= 0.34 ? '#115E38' : '#FFFFFF'}
            stroke="#115E38"
            strokeWidth="2.2"
          />
          <circle
            cx={ROUTE_WAYPOINTS.checkpointB.x}
            cy={ROUTE_WAYPOINTS.checkpointB.y}
            r="5"
            fill={snapshot.progress >= 0.68 ? '#115E38' : '#FFFFFF'}
            stroke="#115E38"
            strokeWidth="2.2"
          />

          {/* Origin Marker: VOICE DOST Express Hub */}
          <g transform={`translate(${ROUTE_WAYPOINTS.hub.x}, ${ROUTE_WAYPOINTS.hub.y})`}>
            <circle r="15" fill="#FFFFFF" stroke="#115E38" strokeWidth="2.5" />
            <circle r="10.5" fill="#EBF5EF" />
            {/* Native crisp storefront icon */}
            <path
              d="M -6 -2 L -5 -6 L 5 -6 L 6 -2 M -5 -2 V 5 H 5 V -2 M -2 5 V 1 H 2 V 5"
              fill="none"
              stroke="#115E38"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="-44" y="20" width="88" height="18" rx="6" fill="#FFFFFF" stroke="#D1E4D8" strokeWidth="1" />
            <text
              x="0"
              y="32"
              textAnchor="middle"
              fill="#0B3D24"
              fontSize="9.5"
              fontWeight="700"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              VOICE DOST Hub
            </text>
          </g>

          {/* Destination Marker: Customer Doorstep */}
          <g transform={`translate(${ROUTE_WAYPOINTS.destination.x}, ${ROUTE_WAYPOINTS.destination.y})`}>
            <circle r="18" fill="#16A34A" opacity="0.14" />
            <circle r="14" fill="#115E38" stroke="#FFFFFF" strokeWidth="2.5" />
            {/* Native crisp home icon */}
            <path
              d="M -6 0 L 0 -5.5 L 6 0 M -4.2 -1 V 5 H 4.2 V -1 M -1.4 5 V 1.8 H 1.4 V 5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="-58" y="-38" width="116" height="19" rx="6" fill="#0B3D24" />
            <text
              x="0"
              y="-25.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9.5"
              fontWeight="600"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {shortDestination}
            </text>
          </g>

          {/* Live Animated Delivery Bike Icon Marker */}
          <g
            data-testid={`delivery-bike-marker-${order.id}`}
            data-x={bikeX}
            data-y={bikeY}
            transform={`translate(${bikeX}, ${bikeY})`}
          >
            {/* Live GPS ripple around moving delivery bike */}
            {isPlaying && !prefersReducedMotion && (
              <circle r="22" fill="#16A34A" opacity="0.18">
                <animate attributeName="r" values="16;27;16" dur="1.8s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.28;0.04;0.28" dur="1.8s" repeatCount="indefinite" />
              </circle>
            )}

            {/* High-contrast Circular Bike Badge with Delivery Bike & Grocery Box Vector */}
            <g transform={`rotate(${bikeHeading})`} filter={`url(#bike-shadow-${order.id})`}>
              <circle r="17.5" fill="#115E38" stroke="#FFFFFF" strokeWidth="3" />
              <g transform="translate(-11, -10.5)">
                {/* Rear green grocery delivery box */}
                <rect x="2" y="4.5" width="6.5" height="5.5" rx="1.2" fill="#DCFCE7" stroke="#0B3D24" strokeWidth="0.9" />
                {/* Rear & front wheels */}
                <circle cx="5.5" cy="14.5" r="3.1" fill="none" stroke="#FFFFFF" strokeWidth="1.7" />
                <circle cx="17" cy="14.5" r="3.1" fill="none" stroke="#FFFFFF" strokeWidth="1.7" />
                {/* Bike frame, seat & handlebars */}
                <path
                  d="M 5.5 14.5 L 10.5 14.5 L 13.5 9.2 L 17 14.5 M 9.5 9.8 L 14.2 9.8 M 13.5 9.2 L 15 6.2 L 17.5 6.2"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Rider helmet */}
                <circle cx="11.6" cy="5.2" r="1.8" fill="#86EFAC" />
              </g>
            </g>

            {/* Floating Live ETA Callout above the bike */}
            <g transform="translate(0, -28)">
              <rect x="-28" y="-11" width="56" height="17" rx="8.5" fill="#FFFFFF" stroke="#115E38" strokeWidth="1.2" />
              <text
                x="0"
                y="0.5"
                textAnchor="middle"
                fill="#0B3D24"
                fontSize="9"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, sans-serif"
              >
                {snapshot.etaMinutes} min
              </text>
            </g>
          </g>
        </svg>
      </div>

      {/* Bottom Partner & Progress Summary Bar */}
      <div className="px-4 py-2.5 bg-white border-t border-[#DCEEE3] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#111814] min-w-0">
          <span className="font-semibold shrink-0">{partner.name}</span>
          <span aria-hidden="true" className="text-[#8BA396]">
            ·
          </span>
          <span className="text-[#526058] truncate">{partner.vehicle}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#526058] shrink-0">
          <Clock className="w-3.5 h-3.5 text-[#115E38]" aria-hidden="true" />
          <span>{snapshot.riderNote}</span>
        </div>
      </div>
    </div>
  );
}
