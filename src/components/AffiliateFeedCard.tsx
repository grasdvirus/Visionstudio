import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Check, Copy, Link2, Repeat2 } from 'lucide-react';
import { CATEGORY_SHORT_LABELS, type AffiliateLink } from '../types';
import { ToolAvatar } from './AvatarBadges';
import { SmartImage } from './SmartImage';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface AffiliateFeedCardProps {
  link: AffiliateLink;
  creatorName: string;
  creatorAvatar: string;
  index: number;
  onNotify: (msg: string) => void;
}

export function AffiliateFeedCard({
  link,
  creatorName,
  creatorAvatar,
  index,
  onNotify,
}: AffiliateFeedCardProps) {
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyCode = async () => {
    if (!link.promoCode) return;
    try {
      await navigator.clipboard.writeText(link.promoCode);
      setCopiedCode(true);
      onNotify(`Code « ${link.promoCode} » copié.`);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      onNotify('Copie impossible.');
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      onNotify(`Lien de ${link.title} copié.`);
    } catch {
      onNotify('Copie impossible.');
    }
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{
        duration: 0.28,
        delay: Math.min(index * 0.03, 0.16),
        ease: EDITORIAL_EASE,
      }}
      className="ui-card overflow-hidden"
    >
      {/* Optional repost-style top strip for featured tools */}
      {link.featured && (
        <div className="px-5 py-2.5 bg-[#F4F6F8]/85 border-b border-[#EAEEF2] flex items-center gap-2 text-xs text-[#7C8591]">
          {creatorAvatar ? (
            <img
              src={creatorAvatar}
              alt=""
              referrerPolicy="no-referrer"
              className="w-5 h-5 rounded-full object-cover"
            />
          ) : (
            <span className="w-5 h-5 rounded-full bg-[#111315] text-white text-[9px] font-bold flex items-center justify-center">
              {creatorName.slice(0, 1)}
            </span>
          )}
          <span className="font-semibold text-[#111315]">{creatorName}</span>
          <span>recommande ceci</span>
          <Repeat2 className="w-3.5 h-3.5 ml-auto text-[#7C8591]" />
        </div>
      )}

      <div className="p-5">
        {/* Card author header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ToolAvatar title={link.title} category={link.category} size="md" />
            <div className="min-w-0">
              <h3 className="font-display text-[15px] font-bold text-[#111315] truncate leading-snug">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="hover:underline underline-offset-2"
                >
                  {link.title}
                </a>
              </h3>
              <p className="text-xs text-[#7C8591] truncate">
                {CATEGORY_SHORT_LABELS[link.category]} · {link.providerDomain}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyUrl}
            title="Copier le lien"
            aria-label={`Copier le lien de ${link.title}`}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#7C8591] hover:bg-[#F4F6F8] hover:text-[#111315] transition-colors cursor-pointer shrink-0"
          >
            <Link2 className="w-4 h-4" />
          </button>
        </div>

        {/* Post description prose */}
        <p className="mt-3.5 text-sm text-[#2A2F35] leading-relaxed">
          {link.description}
        </p>

        {/* Optional uploaded image or video preview */}
        {link.mediaUrl && (
          <div className="mt-3.5 rounded-2xl overflow-hidden border border-[#E8ECEF] bg-[#F4F6F8] aspect-[16/9]">
            <SmartImage
              src={link.mediaUrl}
              alt={link.title}
              fallbackTitle={link.title}
              interactiveVideo
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Optional offer / copyable promo code pill */}
        {(link.offerLabel || link.promoCode) && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {link.offerLabel && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#F4F6F8] border border-[#E8ECEF] text-xs font-medium text-[#111315]">
                {link.offerLabel}
              </span>
            )}
            {link.promoCode && (
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111315]/5 border border-[#111315]/15 text-xs font-mono font-medium text-[#111315] hover:bg-[#111315]/10 transition-colors cursor-pointer"
              >
                <span>{copiedCode ? 'Copié' : link.promoCode}</span>
                <AnimatePresence mode="wait" initial={false}>
                  {copiedCode ? (
                    <motion.span
                      key="ok"
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="cp"
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.6, opacity: 0 }}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            )}
          </div>
        )}

        {/* Bottom action row */}
        <div className="mt-4 pt-3.5 border-t border-[#F0F2F5] flex items-center justify-between gap-3">
          <span className="text-xs text-[#7C8591] truncate">
            Lien partenaire · {link.providerDomain}
          </span>
          <motion.a
            whileTap={{ scale: 0.96 }}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#111315] text-white text-xs font-semibold hover:bg-[#272A2E] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Découvrir</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </motion.a>
        </div>
      </div>
    </motion.article>
  );
}
