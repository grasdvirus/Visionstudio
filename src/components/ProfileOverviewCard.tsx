import { motion } from 'framer-motion';
import { LayoutGrid } from 'lucide-react';
import type { SiteProfile } from '../types';
import { SmartImage } from './SmartImage';
import { VerifiedBadge } from './VerifiedBadge';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface ProfileOverviewCardProps {
  profile: SiteProfile;
  linksCount: number;
  projectsCount: number;
  onPrimaryAction: () => void;
  onNewsletterAction: () => void;
  onOpenGlassMenu: () => void;
}

export function ProfileOverviewCard({
  profile,
  linksCount,
  projectsCount,
  onPrimaryAction,
  onNewsletterAction,
  onOpenGlassMenu,
}: ProfileOverviewCardProps) {
  const stats =
    profile.metrics && profile.metrics.length >= 3
      ? profile.metrics.slice(0, 3)
      : [
          { value: String(linksCount), label: 'Outils' },
          { value: String(projectsCount), label: 'Projets' },
          { value: '100 %', label: 'Vérifiés' },
        ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
      className="ui-card p-4 sm:p-5"
    >
      {/* Top row: Circular avatar + 3 centered counters */}
      <div className="flex items-center gap-4 sm:gap-5">
        <div className="w-[74px] h-[74px] sm:w-[82px] sm:h-[82px] rounded-full overflow-hidden border border-[#E5E9EE] bg-[#F4F6F8] shrink-0 ring-3 ring-[#F4F6F8]">
          <SmartImage
            src={profile.heroImageUrl}
            alt={profile.creatorName}
            fallbackTitle={profile.creatorName.slice(0, 2).toUpperCase()}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 grid grid-cols-3 gap-2 sm:gap-3 text-center">
          {stats.map((item, idx) => (
            <div key={`${item.label}-${idx}`} className="min-w-0">
              <p className="font-display text-[18px] sm:text-[21px] font-bold tracking-tight text-[#111315] tabular-nums leading-tight truncate">
                {item.value}
              </p>
              <p className="text-[12px] font-bold text-[#565F6B] mt-0.5 truncate">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Name & bio */}
      <div className="mt-3.5">
        <h1 className="font-display text-[18px] sm:text-[20px] font-bold tracking-tight text-[#111315] leading-snug inline-flex items-center gap-1.5 flex-wrap">
          <span>{profile.creatorName}</span>
          <VerifiedBadge size="md" />
        </h1>
        <p className="text-[13px] font-bold text-[#565F6B] mt-0.5">{profile.roleHeadline}</p>
        <p className="mt-2 text-[14px] sm:text-[14.5px] font-bold text-[#2A2F35] leading-[1.45]">
          {profile.heroLead}
        </p>
        {profile.location && (
          <p className="mt-1.5 text-[12px] font-bold text-[#565F6B]">{profile.location}</p>
        )}
      </div>

      {/* Primary CTA + centered circular Liquid Glass menu trigger + Newsletter */}
      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={onPrimaryAction}
          className="h-10.5 rounded-full bg-[#111315] text-white text-[13px] sm:text-[13.5px] font-bold hover:bg-[#272A2E] transition-colors cursor-pointer whitespace-nowrap px-3.5 truncate"
        >
          {profile.primaryCtaLabel}
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          onClick={onOpenGlassMenu}
          aria-label="Ouvrir le menu d’actions rapides"
          title="Actions rapides"
          className="liquid-glass-orb w-11 h-11 rounded-full flex items-center justify-center text-[#111315] cursor-pointer shrink-0"
        >
          <LayoutGrid className="w-[19px] h-[19px]" strokeWidth={2.4} />
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={onNewsletterAction}
          className="h-10.5 rounded-full bg-white border border-[#E2E7EC] text-[#111315] text-[13px] sm:text-[13.5px] font-bold hover:bg-[#F4F6F8] transition-colors cursor-pointer whitespace-nowrap px-3.5 truncate"
        >
          Newsletter
        </motion.button>
      </div>
    </motion.section>
  );
}
