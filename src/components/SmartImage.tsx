import { useEffect, useState } from 'react';
import { Layers } from 'lucide-react';
import {
  inferCloudinaryPosterUrl,
  isVideoMediaUrl,
  normalizeMediaUrl,
} from '../services/storageService';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  interactiveVideo?: boolean;
}

export function SmartImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  interactiveVideo = false,
}: SmartImageProps) {
  const cleanSrc = normalizeMediaUrl(src);
  const [failed, setFailed] = useState(false);

  // Reset error state whenever the URL changes (critical for live admin previews)
  useEffect(() => {
    setFailed(false);
  }, [cleanSrc]);

  if (!cleanSrc || failed) {
    return (
      <div className="w-full h-full bg-[#F4F6F8] flex flex-col items-center justify-center p-6 text-center text-[#7C8591]">
        <Layers className="w-6 h-6 mb-2 opacity-60" strokeWidth={1.6} />
        <p className="font-display text-base font-semibold text-[#111315] max-w-xs leading-snug">
          {fallbackTitle || alt}
        </p>
      </div>
    );
  }

  if (isVideoMediaUrl(cleanSrc)) {
    const poster = inferCloudinaryPosterUrl(cleanSrc);
    return (
      <video
        key={cleanSrc}
        src={cleanSrc}
        poster={poster}
        aria-label={alt}
        className={className}
        playsInline
        preload="metadata"
        controls={interactiveVideo}
        muted={!interactiveVideo}
        autoPlay={!interactiveVideo}
        loop={!interactiveVideo}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <img
      key={cleanSrc}
      src={cleanSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
