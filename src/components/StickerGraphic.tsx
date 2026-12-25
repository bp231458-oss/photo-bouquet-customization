import { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface RealStickerThumbProps {
  src: string;
  alt: string;
  size?: number;
  className?: string;
}

/**
 * Displays the owner's actual extracted transparent-background PNG sticker
 * cutout with soft drop shadow so white die-cut borders pop cleanly.
 */
export function RealStickerThumb({
  src,
  alt,
  size = 52,
  className = '',
}: RealStickerThumbProps) {
  const [errored, setErrored] = useState(false);

  if (errored || !src) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg bg-[#F7EFF1] text-[#B84A6A] ${className}`}
        style={{ width: size, height: size }}
      >
        <Sparkles className="w-4 h-4" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={`object-contain select-none drop-shadow-[0_2px_3px_rgba(45,33,40,0.22)] ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
