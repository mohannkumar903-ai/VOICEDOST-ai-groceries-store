import { useEffect, useState } from 'react';
import { APIProvider, AdvancedMarker, Map as GoogleMap, Pin } from '@vis.gl/react-google-maps';
import { Crosshair, Loader2, MapPin, Navigation } from 'lucide-react';
import { LiveLocation } from '../types';

const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

let cachedMapsKey: string | null = null;
let keyPromise: Promise<string> | null = null;

async function resolveMapsApiKey(): Promise<string> {
  const envKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim();
  if (envKey && envKey !== 'MY_GOOGLE_MAPS_API_KEY') {
    return envKey;
  }
  if (cachedMapsKey !== null) {
    return cachedMapsKey;
  }
  if (!keyPromise) {
    keyPromise = fetch('/api/config/maps')
      .then((res) => (res.ok ? res.json() : { apiKey: '' }))
      .then((data: { apiKey?: string }) => {
        cachedMapsKey = (data.apiKey || '').trim();
        return cachedMapsKey;
      })
      .catch(() => {
        cachedMapsKey = '';
        return '';
      });
  }
  return keyPromise;
}

interface LiveLocationMapProps {
  location: LiveLocation | null;
  detecting: boolean;
  error?: string;
  language?: string;
  compact?: boolean;
  onDetectLiveLocation: () => void;
  onSelectCoordinates?: (lat: number, lng: number) => void;
}

export function LiveLocationMap({
  location,
  detecting,
  error,
  language = 'en',
  compact = false,
  onDetectLiveLocation,
  onSelectCoordinates,
}: LiveLocationMapProps) {
  const [apiKey, setApiKey] = useState<string>('');
  const [keyLoaded, setKeyLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void resolveMapsApiKey().then((key) => {
      if (active) {
        setApiKey(key);
        setKeyLoaded(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const mapHeightClass = compact ? 'h-36' : 'h-48';

  return (
    <div className="rounded-xl border border-[#DCEEE3] bg-white overflow-hidden">
      {/* Live Location Header Bar */}
      <div className="px-3.5 py-2.5 bg-[#F4FAF6] border-b border-[#DCEEE3] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#115E38] text-white flex items-center justify-center shrink-0">
            <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#115E38]">
              Auto Live Delivery Location
            </p>
            <p className="text-xs font-medium text-[#111814] truncate">
              {location
                ? location.formattedAddress
                : detecting
                ? 'Detecting live GPS coordinates...'
                : 'Tap Detect GPS to pin your delivery address'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDetectLiveLocation}
          disabled={detecting}
          className="px-2.5 py-1.5 rounded-lg bg-[#115E38] text-white text-xs font-semibold hover:bg-[#0B3D24] disabled:opacity-60 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          {detecting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          {location ? 'Refresh GPS' : 'Detect GPS'}
        </button>
      </div>

      {error && (
        <div role="alert" className="px-3.5 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-900">
          {error}
        </div>
      )}

      {/* Interactive Google Map when location + key available */}
      {location && keyLoaded && apiKey ? (
        <div className={`w-full ${mapHeightClass} relative bg-[#EBF5EF]`}>
          <APIProvider apiKey={apiKey} libraries={['marker']} region="IN" language={language}>
            <GoogleMap
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
              center={{ lat: location.lat, lng: location.lng }}
              defaultZoom={16}
              gestureHandling="cooperative"
              disableDefaultUI
              onClick={(ev) => {
                const coords = ev.detail.latLng;
                if (coords && onSelectCoordinates) {
                  onSelectCoordinates(coords.lat, coords.lng);
                }
              }}
            >
              <AdvancedMarker
                position={{ lat: location.lat, lng: location.lng }}
                title={location.formattedAddress}
              >
                <Pin background="#115E38" borderColor="#0B3D24" glyphColor="#FFFFFF" />
              </AdvancedMarker>
            </GoogleMap>
          </APIProvider>
          <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-md bg-white/95 border border-neutral-200 text-[11px] font-mono text-[#111814] shadow-sm pointer-events-none">
            {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
            {location.postalCode ? ` · PIN ${location.postalCode}` : ''}
          </div>
        </div>
      ) : location ? (
        <div className="px-3.5 py-3 bg-[#F7F9F7] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2 min-w-0">
            <MapPin className="w-4 h-4 text-[#115E38] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold text-[#111814] truncate">{location.street}</p>
              <p className="text-[#526058]">
                {location.city} · PIN {location.postalCode} ({location.lat.toFixed(4)}, {location.lng.toFixed(4)})
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
