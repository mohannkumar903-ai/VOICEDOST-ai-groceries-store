import { useState } from 'react';
import { Droplets, Leaf, Sparkles, SprayCan } from 'lucide-react';

interface ProductVisualProps {
  imageUrl: string;
  alt: string;
  className?: string;
}

export function ProductVisual({ imageUrl, alt, className = '' }: ProductVisualProps) {
  const [failed, setFailed] = useState(false);

  const [baseUrl] = (imageUrl || '').split('#');
  const isStudioPackshot =
    baseUrl.includes('/sku_') ||
    baseUrl.includes('/brand_amul_milk_') ||
    baseUrl.includes('/brand_maggi_noodles_');

  if (baseUrl.startsWith('svg:') || failed || !baseUrl) {
    const key = baseUrl.replace('svg:', '');
    const isPersonal = key.startsWith('personal');
    const isLaundry = key.includes('laundry');
    const isHandwash = key.includes('handwash');

    return (
      <div
        className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden ${
          isPersonal
            ? 'bg-gradient-to-br from-[#F2F8F4] via-[#E5F2EA] to-[#D6EBDD]'
            : 'bg-gradient-to-br from-[#F4F7F4] via-[#E9F1EC] to-[#DCE9E1]'
        } ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="text-[#115E38]/70">
          {isPersonal ? (
            <Leaf className="w-8 h-8" />
          ) : isLaundry ? (
            <Droplets className="w-8 h-8" />
          ) : isHandwash ? (
            <Sparkles className="w-8 h-8" />
          ) : (
            <SprayCan className="w-8 h-8" />
          )}
        </div>
        <div className="sr-only">{alt}</div>
      </div>
    );
  }

  return (
    <div
      className={`w-full h-full overflow-hidden flex items-center justify-center ${
        isStudioPackshot ? 'bg-[#F6F6F4]' : 'bg-[#F9FAF9]'
      } ${className}`}
    >
      <img
        src={baseUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full transition-transform duration-300 ${
          isStudioPackshot ? 'object-contain' : 'object-cover'
        }`}
        loading="lazy"
      />
    </div>
  );
}
