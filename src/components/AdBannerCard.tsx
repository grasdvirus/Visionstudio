import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Megaphone,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  inferCloudinaryPosterUrl,
  normalizeMediaUrl,
} from '../services/storageService';
import type { AdBanner } from '../types';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface AdBannerCardProps {
  ad: AdBanner;
  onNotify?: (msg: string) => void;
  previewMode?: boolean;
}

const ASPECT_CLASSES: Record<AdBanner['aspectRatio'], string> = {
  '16/9': 'aspect-[16/9]',
  '4/3': 'aspect-[4/3]',
  '21/9': 'aspect-[21/9]',
};

export function AdBannerCard({ ad, onNotify, previewMode = false }: AdBannerCardProps) {
  const images = useMemo(
    () => (ad.imageUrls || []).map(normalizeMediaUrl).filter(Boolean),
    [ad.imageUrls],
  );
  const videoSrc = normalizeMediaUrl(ad.videoUrl || '');
  const posterSrc =
    normalizeMediaUrl(ad.posterUrl || '') || inferCloudinaryPosterUrl(videoSrc) || undefined;

  const [slideIndex, setSlideIndex] = useState(0);
  const [pausedHover, setPausedHover] = useState(false);
  const [copied, setCopied] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [imgError, setImgError] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaContainerRef = useRef<HTMLDivElement | null>(null);
  const [isVisibleOnScreen, setIsVisibleOnScreen] = useState(previewMode);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [userPausedVideo, setUserPausedVideo] = useState(false);

  const intervalMs = Math.max(2, Math.min(15, ad.autoScrollSeconds || 4)) * 1000;
  const accent = /^#[0-9a-fA-F]{6}$/.test(ad.accentColor) ? ad.accentColor : '#111315';

  useEffect(() => {
    setVideoError(false);
    setUserPausedVideo(false);
  }, [videoSrc]);

  useEffect(() => {
    setImgError(false);
  }, [slideIndex, images.length]);

  // Auto-scrolling carousel for image ads
  useEffect(() => {
    if (ad.mediaType !== 'images' || images.length <= 1 || pausedHover) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % images.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [ad.mediaType, images.length, pausedHover, intervalMs]);

  useEffect(() => {
    if (slideIndex >= images.length && images.length > 0) {
      setSlideIndex(0);
    }
  }, [images.length, slideIndex]);

  // IntersectionObserver for automatic video playback when visibly on screen
  useEffect(() => {
    if (ad.mediaType !== 'video') return;
    if (previewMode) {
      setIsVisibleOnScreen(true);
      return;
    }
    const target = mediaContainerRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setIsVisibleOnScreen(Boolean(entry && entry.isIntersecting && entry.intersectionRatio >= 0.45));
      },
      { threshold: [0, 0.25, 0.45, 0.7] },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [ad.mediaType, previewMode]);

  useEffect(() => {
    if (ad.mediaType !== 'video' || !videoSrc || videoError) return;
    const video = videoRef.current;
    if (!video) return;

    if (isVisibleOnScreen && !userPausedVideo) {
      video.muted = isMuted;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [ad.mediaType, videoSrc, videoError, isVisibleOnScreen, userPausedVideo, isMuted]);

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      setUserPausedVideo(false);
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      setUserPausedVideo(true);
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleCopyPromo = async () => {
    if (!ad.promoCode) return;
    try {
      await navigator.clipboard.writeText(ad.promoCode);
      setCopied(true);
      onNotify?.(`Code promo « ${ad.promoCode} » copié.`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify?.('Impossible de copier le code.');
    }
  };

  const goPrev = () => {
    if (images.length <= 1) return;
    setSlideIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const goNext = () => {
    if (images.length <= 1) return;
    setSlideIndex((prev) => (prev + 1) % images.length);
  };

  return (
    <motion.article
      initial={previewMode ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
      className="ui-card overflow-hidden border-[#E5E9EE]"
      style={{
        borderColor: `${accent}33`,
      }}
      onMouseEnter={() => setPausedHover(true)}
      onMouseLeave={() => setPausedHover(false)}
      onTouchStart={() => setPausedHover(true)}
      onTouchEnd={() => setPausedHover(false)}
    >
      {/* Top Sponsored Strip */}
      <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-7 h-7 rounded-full text-white flex items-center justify-center shrink-0"
            style={{ backgroundColor: accent }}
          >
            <Megaphone className="w-3.5 h-3.5" strokeWidth={2.4} />
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-bold text-[#111315] truncate leading-tight">
              {ad.sponsorName || ad.title || 'Sponsor'}
            </p>
            <p className="text-[11px] font-bold text-[#565F6B] leading-tight">
              {ad.mediaType === 'video'
                ? 'Publicité vidéo'
                : images.length > 1
                  ? `Diaporama · ${images.length} visuels`
                  : 'Annonce'}
            </p>
          </div>
        </div>

        <span
          className="px-2.5 py-1 rounded-full text-[10.5px] font-bold text-white shrink-0"
          style={{ backgroundColor: accent }}
        >
          {ad.badgeLabel || 'Sponsorisé'}
        </span>
      </div>

      {/* Media Stage: Auto-scrolling Image Carousel OR Auto-playing Video */}
      <div className="px-3.5">
        <div
          ref={mediaContainerRef}
          className={`relative rounded-2xl overflow-hidden bg-[#111315] ${ASPECT_CLASSES[ad.aspectRatio] || 'aspect-[16/9]'}`}
        >
          {ad.mediaType === 'video' && videoSrc ? (
            videoError ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center text-white/85 bg-[#1C232E] gap-2">
                <AlertCircle className="w-6 h-6 text-rose-400" />
                <p className="text-xs font-bold leading-snug max-w-xs">
                  Vidéo indisponible. Vérifiez le lien Cloudinary (format MP4/WebM public).
                </p>
              </div>
            ) : (
              <>
                <video
                  key={videoSrc}
                  ref={videoRef}
                  src={videoSrc}
                  poster={posterSrc}
                  muted={isMuted}
                  loop
                  playsInline
                  preload="metadata"
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onError={() => setVideoError(true)}
                  onClick={handleTogglePlay}
                  className="w-full h-full object-cover cursor-pointer"
                />

                {/* Video status + controls */}
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/70 via-black/25 to-transparent flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Mettre la vidéo en pause' : 'Lire la vidéo'}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/90 text-[#111315] text-[11.5px] font-bold hover:bg-white cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" strokeWidth={2.5} />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" strokeWidth={2.5} />
                        <span>Lire</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
                    className="w-8 h-8 rounded-full bg-white/90 text-[#111315] flex items-center justify-center hover:bg-white cursor-pointer"
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4" strokeWidth={2.4} />
                    ) : (
                      <Volume2 className="w-4 h-4" strokeWidth={2.4} />
                    )}
                  </button>
                </div>
              </>
            )
          ) : images.length > 0 ? (
            imgError ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-5 text-center text-white/85 bg-[#1C232E] gap-2">
                <AlertCircle className="w-6 h-6 text-rose-400" />
                <p className="text-xs font-bold leading-snug max-w-xs">
                  Image indisponible. Vérifiez le lien Cloudinary.
                </p>
              </div>
            ) : (
              <>
                <AnimatePresence mode="wait">
                  <motion.img
                    key={`${ad.id}-slide-${slideIndex}-${images[slideIndex]}`}
                    src={images[slideIndex]}
                    alt={`${ad.title} (${slideIndex + 1})`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    initial={{ opacity: 0.25, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.25, scale: 0.98 }}
                    transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
                    className="w-full h-full object-cover"
                  />
                </AnimatePresence>

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Image précédente"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8.5 h-8.5 rounded-full bg-black/50 text-white backdrop-blur-sm flex items-center justify-center hover:bg-black/75 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4.5 h-4.5" strokeWidth={2.5} />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Image suivante"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8.5 h-8.5 rounded-full bg-black/50 text-white backdrop-blur-sm flex items-center justify-center hover:bg-black/75 transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4.5 h-4.5" strokeWidth={2.5} />
                    </button>

                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/55 text-white text-[10.5px] font-bold tabular-nums backdrop-blur-sm">
                      {slideIndex + 1}/{images.length}
                    </span>

                    {/* Auto-scroll progress dots */}
                    <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm">
                      {images.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSlideIndex(idx)}
                          aria-label={`Aller à l’image ${idx + 1}`}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            idx === slideIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/50'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            )
          ) : (
            <div className="w-full h-full flex items-center justify-center p-5 text-center text-white/60 bg-[#1C232E]">
              <p className="text-xs font-bold">
                Collez un lien Cloudinary (image ou vidéo) pour voir l’aperçu ici.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Rich Content + Promo + CTA */}
      <div className="p-4 space-y-3">
        <div>
          <h3 className="font-display text-[16px] sm:text-[17px] font-bold text-[#111315] leading-snug">
            {ad.title || 'Titre de la publicité'}
          </h3>
          {ad.description && (
            <p className="mt-1 text-[13.5px] font-bold text-[#565F6B] leading-relaxed">
              {ad.description}
            </p>
          )}
        </div>

        {(ad.promoCode || (ad.ctaLabel && ad.ctaUrl.startsWith('https://'))) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {ad.promoCode ? (
              <button
                type="button"
                onClick={() => void handleCopyPromo()}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[#F4F6F8] border border-dashed border-[#7C8591] text-[12px] font-bold text-[#111315] hover:bg-[#E5E9EE] transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2.6} />
                ) : (
                  <Copy className="w-3.5 h-3.5" strokeWidth={2.3} />
                )}
                <span className="font-mono">{ad.promoCode}</span>
              </button>
            ) : (
              <span />
            )}

            {ad.ctaUrl && ad.ctaUrl.startsWith('https://') && (
              <a
                href={ad.ctaUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex items-center gap-1.5 h-9.5 px-4.5 rounded-full text-white text-[13px] font-bold hover:opacity-90 transition-opacity whitespace-nowrap"
                style={{ backgroundColor: accent }}
              >
                <span>{ad.ctaLabel || 'Découvrir'}</span>
                <ArrowUpRight className="w-4 h-4" strokeWidth={2.4} />
              </a>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
}
