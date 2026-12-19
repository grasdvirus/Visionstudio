import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pin, PinOff } from 'lucide-react';
import type { ChatMessage } from '../types';
import { formatRelativeTimeFr } from '../services/chatService';
import { VerifiedBadge } from './VerifiedBadge';
import type { MemberModalTarget } from './MemberProfileModal';

interface PinnedMessagesCarouselProps {
  messages: ChatMessage[];
  isAdmin: boolean;
  busyPinId: string | null;
  onTogglePin: (msg: ChatMessage) => void;
  onOpenAuthor: (target: MemberModalTarget) => void;
  onJumpToMessage?: (messageId: string) => void;
}

export function PinnedMessagesCarousel({
  messages,
  isAdmin,
  busyPinId,
  onTogglePin,
  onOpenAuthor,
  onJumpToMessage,
}: PinnedMessagesCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (activeIndex >= messages.length && messages.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, messages.length]);

  if (messages.length === 0) return null;

  const isCarousel = messages.length > 1;

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild?.getBoundingClientRect().width || el.clientWidth;
    if (cardWidth <= 0) return;
    const idx = Math.round(el.scrollLeft / (cardWidth + 10));
    setActiveIndex(Math.max(0, Math.min(messages.length - 1, idx)));
  };

  const scrollToIndex = (nextIdx: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const bounded = Math.max(0, Math.min(messages.length - 1, nextIdx));
    const child = el.children.item(bounded) as HTMLElement | null;
    if (child) {
      el.scrollTo({ left: child.offsetLeft - 2, behavior: 'smooth' });
      setActiveIndex(bounded);
    }
  };

  return (
    <section
      aria-label={isCarousel ? 'Messages épinglés' : 'Message épinglé'}
      className="ui-card p-3.5 sm:p-4 border-[#1D9BF0]/30 bg-gradient-to-br from-[#F0F7FF] via-white to-white"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-6 h-6 rounded-full bg-[#1D9BF0]/15 text-[#1D9BF0] flex items-center justify-center shrink-0">
            <Pin className="w-3.5 h-3.5" strokeWidth={2.5} />
          </span>
          <span className="text-[12px] font-bold text-[#1D9BF0] truncate">
            {isCarousel ? `${messages.length} messages épinglés` : 'Message épinglé'}
          </span>
        </div>

        {isCarousel && (
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-bold text-[#565F6B] tabular-nums">
              {activeIndex + 1}/{messages.length}
            </span>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Message épinglé précédent"
              className="hidden sm:inline-flex w-7 h-7 rounded-full border border-[#E5E9EE] bg-white items-center justify-center text-[#111315] hover:bg-[#F4F6F8] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.4} />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(activeIndex + 1)}
              disabled={activeIndex >= messages.length - 1}
              aria-label="Message épinglé suivant"
              className="hidden sm:inline-flex w-7 h-7 rounded-full border border-[#E5E9EE] bg-white items-center justify-center text-[#111315] hover:bg-[#F4F6F8] disabled:opacity-35 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={2.4} />
            </button>
          </div>
        )}
      </div>

      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        className={
          isCarousel
            ? 'flex gap-2.5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-0.5'
            : ''
        }
      >
        {messages.map((msg) => {
          const isBusy = busyPinId === `pin-${msg.id}`;
          return (
            <article
              key={msg.id}
              className={`${
                isCarousel ? 'min-w-[88%] sm:min-w-[80%] snap-start shrink-0' : 'w-full'
              } rounded-2xl border border-[#1D9BF0]/20 bg-white/95 p-3 shadow-[0_2px_8px_rgba(29,155,240,0.06)]`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenAuthor({
                      userId: msg.authorUid,
                      fallbackName: msg.authorName,
                      fallbackHandle: msg.authorHandle,
                      fallbackPhotoUrl: msg.authorPhotoUrl,
                      fallbackVerified: Boolean(msg.isVerifiedAuthor),
                    })
                  }
                  className="flex items-center gap-2 min-w-0 text-left cursor-pointer group"
                >
                  <span className="w-8 h-8 rounded-full overflow-hidden border border-[#E5E9EE] bg-[#111315] text-white flex items-center justify-center shrink-0 text-xs font-bold">
                    {msg.authorPhotoUrl ? (
                      <img
                        src={msg.authorPhotoUrl}
                        alt={msg.authorName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      msg.authorName.slice(0, 1).toUpperCase()
                    )}
                  </span>
                  <span className="min-w-0 flex items-center flex-wrap gap-x-1.5">
                    <span className="text-[13px] font-bold text-[#111315] group-hover:underline truncate">
                      {msg.authorName}
                    </span>
                    {msg.isVerifiedAuthor && <VerifiedBadge size="sm" />}
                    <span className="text-[11.5px] font-bold text-[#565F6B] whitespace-nowrap">
                      {formatRelativeTimeFr(msg.createdAt)}
                    </span>
                  </span>
                </button>

                {isAdmin && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    disabled={isBusy}
                    onClick={() => onTogglePin(msg)}
                    title="Désépingler ce message"
                    aria-label="Désépingler ce message"
                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full bg-[#F4F6F8] text-[#111315] hover:bg-rose-50 hover:text-rose-600 text-[11px] font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap disabled:opacity-50"
                  >
                    <PinOff className="w-3 h-3" strokeWidth={2.4} />
                    <span className="hidden sm:inline">Retirer</span>
                  </motion.button>
                )}
              </div>

              <p className="mt-2 text-[13.5px] sm:text-[14px] font-bold text-[#1B1F24] leading-[1.42] whitespace-pre-wrap break-words line-clamp-4">
                {msg.text}
              </p>

              {onJumpToMessage && (
                <button
                  type="button"
                  onClick={() => onJumpToMessage(msg.id)}
                  className="mt-2 text-[11.5px] font-bold text-[#1D9BF0] hover:underline cursor-pointer"
                >
                  Voir dans le fil
                </button>
              )}
            </article>
          );
        })}
      </div>

      {isCarousel && (
        <div className="flex items-center justify-center gap-1.5 mt-2.5" aria-hidden="true">
          {messages.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => scrollToIndex(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === activeIndex ? 'w-5 bg-[#1D9BF0]' : 'w-1.5 bg-[#CFD7DF] hover:bg-[#9AA5B1]'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
