import { motion } from 'framer-motion';
import type { SiteProfile } from '../types';
import { SmartImage } from './SmartImage';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface ProfileOverviewCardProps {
  profile: SiteProfile;
  linksCount: number;
  projectsCount: number;
  onPrimaryAction: () => void;
  onNewsletterAction: () => void;
}

export function ProfileOverviewCard({
  profile,
  linksCount,
  projectsCount,
  onPrimaryAction,
  onNewsletterAction,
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
      className="ui-card p-6 sm:p-7"
    >
      {/* Top row: Circular avatar + 3 centered counters */}
      <div className="flex items-center gap-5 sm:gap-7">
        <div className="w-20 h-20 sm:w-[88px] sm:h-[88px] rounded-full overflow-hidden border border-[#E5E9EE] bg-[#F4F6F8] shrink-0 ring-4 ring-[#F4F6F8]">
          <SmartImage
            src={profile.heroImageUrl}
            alt={profile.creatorName}
            fallbackTitle={profile.creatorName.slice(0, 2).toUpperCase()}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 grid grid-cols-3 gap-2 sm:gap-4 text-center">
          {stats.map((item, idx) => (
            <div key={`${item.label}-${idx}`} className="min-w-0">
              <p className="font-display text-lg sm:text-[22px] font-bold tracking-tight text-[#111315] tabular-nums leading-tight truncate">
                {item.value}
              </p>
              <p className="text-[11px] sm:text-xs font-medium text-[#7C8591] mt-1 truncate">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Name & bio */}
      <div className="mt-5">
        <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#111315]">
          {profile.creatorName}
        </h1>
        <p className="text-xs font-medium text-[#7C8591] mt-0.5">{profile.roleHeadline}</p>
        <p className="mt-2.5 text-sm text-[#4A525D] leading-relaxed">
          {profile.heroLead}
        </p>
        {profile.location && (
          <p className="mt-2 text-xs text-[#7C8591]">{profile.location}</p>
        )}
      </div>

      {/* 2 equal-width rounded pill CTA buttons (mirroring Following / Message) */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onPrimaryAction}
          className="h-11 rounded-full bg-[#111315] text-white text-sm font-semibold hover:bg-[#272A2E] transition-colors cursor-pointer whitespace-nowrap px-4"
        >
          {profile.primaryCtaLabel}
        </motion.button>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onNewsletterAction}
          className="h-11 rounded-full bg-white border border-[#E2E7EC] text-[#111315] text-sm font-semibold hover:bg-[#F4F6F8] transition-colors cursor-pointer whitespace-nowrap px-4"
        >
          Newsletter
        </motion.button>
      </div>
    </motion.section>
  );
}
