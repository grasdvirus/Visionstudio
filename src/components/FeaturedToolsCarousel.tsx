import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { AffiliateLink } from '../types';
import { ToolAvatar } from './AvatarBadges';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface FeaturedToolsCarouselProps {
  links: AffiliateLink[];
}

export function FeaturedToolsCarousel({ links }: FeaturedToolsCarouselProps) {
  const [dismissed, setDismissed] = useState(false);
  const featured = links.filter((l) => l.featured);
  const items = featured.length > 0 ? featured : links.slice(0, 4);

  if (dismissed || items.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, height: 0 }}
        transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
        className="ui-card p-5"
      >
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="font-display text-[15px] font-bold text-[#111315]">
            Outils mis en avant
          </h2>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Masquer la sélection rapide"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[#7C8591] hover:bg-[#F4F6F8] hover:text-[#111315] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 pl-2 pr-2.5 py-2 rounded-full bg-white border border-[#E8ECEF] shrink-0 min-w-[238px] hover:border-[#CFD6DE] transition-colors"
            >
              <ToolAvatar title={item.title} category={item.category} size="md" />
              <div className="min-w-0 flex-1 pr-2">
                <p className="text-sm font-semibold text-[#111315] truncate leading-tight">
                  {item.title}
                </p>
                <p className="text-xs text-[#7C8591] truncate">@{item.providerDomain}</p>
              </div>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="px-4 py-1.5 rounded-full bg-[#111315] text-white text-xs font-semibold hover:bg-[#272A2E] transition-colors whitespace-nowrap shrink-0"
              >
                Voir
              </a>
            </div>
          ))}
        </div>
      </motion.section>
    </AnimatePresence>
  );
}
