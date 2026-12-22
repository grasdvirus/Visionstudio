import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import { ArrowRight, Gamepad2, MessageCircle, Sparkles } from 'lucide-react';
import type {
  AdBanner,
  AffiliateLink,
  ChatCommunity,
  HomeConfig,
  HomeSectionKey,
  ProjectItem,
} from '../types';
import { CommunitiesStrip } from './CommunitiesStrip';
import { AdBannerCard } from './AdBannerCard';
import { AffiliateFeedCard } from './AffiliateFeedCard';
import { ProjectFeedCard } from './ProjectFeedCard';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface HomeFeedSectionProps {
  homeConfig: HomeConfig;
  adBanners: AdBanner[];
  affiliateLinks: AffiliateLink[];
  projects: ProjectItem[];
  communities: ChatCommunity[];
  joinedCommunityIds: Set<string>;
  unreadCount: number;
  unreadCapped: boolean;
  creatorName: string;
  creatorAvatar: string;
  brandName: string;
  user: User | null;
  onSignIn: () => Promise<void>;
  onOpenCommunityChat: (communityId: string, community?: ChatCommunity | null) => void;
  onSelectGame: (project: ProjectItem) => void;
  onGoToolsTab: () => void;
  onGoGamesTab: () => void;
  onNotify: (msg: string) => void;
}

export function HomeFeedSection({
  homeConfig,
  adBanners,
  affiliateLinks,
  projects,
  communities,
  joinedCommunityIds,
  unreadCount,
  unreadCapped,
  creatorName,
  creatorAvatar,
  brandName,
  user,
  onSignIn,
  onOpenCommunityChat,
  onSelectGame,
  onGoToolsTab,
  onGoGamesTab,
  onNotify,
}: HomeFeedSectionProps) {
  const homeAds = adBanners.filter((ad) => ad.published && ad.showOnHome);

  const featuredTools =
    homeConfig.featuredLinkIds.length > 0
      ? homeConfig.featuredLinkIds
          .map((id) => affiliateLinks.find((l) => l.id === id))
          .filter((item): item is AffiliateLink => Boolean(item))
      : affiliateLinks.filter((l) => l.featured).length > 0
        ? affiliateLinks.filter((l) => l.featured).slice(0, 3)
        : affiliateLinks.slice(0, 3);

  const featuredGames =
    homeConfig.featuredGameIds.length > 0
      ? homeConfig.featuredGameIds
          .map((id) => projects.find((p) => p.id === id))
          .filter((item): item is ProjectItem => Boolean(item))
      : projects.slice(0, 3);

  const renderSection = (key: HomeSectionKey): ReactNode => {
    if (key === 'communities') {
      if (!homeConfig.showCommunities) return null;
      return (
        <CommunitiesStrip
          key="home-communities"
          communities={communities}
          joinedCommunityIds={joinedCommunityIds}
          unreadCount={unreadCount}
          unreadCapped={unreadCapped}
          user={user}
          onSignIn={onSignIn}
          onOpenCommunityChat={onOpenCommunityChat}
          onNotify={onNotify}
        />
      );
    }

    if (key === 'ads') {
      if (!homeConfig.showAds || homeAds.length === 0) return null;
      return (
        <div key="home-ads" className="space-y-3.5">
          {homeAds.map((ad) => (
            <AdBannerCard key={ad.id} ad={ad} onNotify={onNotify} />
          ))}
        </div>
      );
    }

    if (key === 'tools') {
      if (!homeConfig.showTools || featuredTools.length === 0) return null;
      return (
        <section key="home-tools" className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="font-display text-[15.5px] font-bold text-[#111315] inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#1D9BF0]" strokeWidth={2.4} />
              <span>Outils à la une</span>
            </h2>
            <button
              type="button"
              onClick={onGoToolsTab}
              className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#1D9BF0] hover:underline cursor-pointer"
            >
              <span>Voir tout</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>
          <div className="space-y-3.5">
            {featuredTools.map((link, idx) => (
              <AffiliateFeedCard
                key={link.id}
                link={link}
                creatorName={creatorName}
                creatorAvatar={creatorAvatar}
                index={idx}
                onNotify={onNotify}
              />
            ))}
          </div>
        </section>
      );
    }

    if (key === 'games') {
      if (!homeConfig.showGames || featuredGames.length === 0) return null;
      return (
        <section key="home-games" className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="font-display text-[15.5px] font-bold text-[#111315] inline-flex items-center gap-1.5">
              <Gamepad2 className="w-4 h-4 text-[#1D9BF0]" strokeWidth={2.4} />
              <span>Game sélectionnés</span>
            </h2>
            <button
              type="button"
              onClick={onGoGamesTab}
              className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[#1D9BF0] hover:underline cursor-pointer"
            >
              <span>Voir tout</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>
          <div className="space-y-3.5">
            {featuredGames.map((project, idx) => (
              <ProjectFeedCard
                key={project.id}
                project={project}
                creatorAvatar={creatorAvatar}
                brandName={brandName}
                index={idx}
                onSelect={onSelectGame}
              />
            ))}
          </div>
        </section>
      );
    }

    return null;
  };

  const orderedSections =
    homeConfig.sectionOrder.length > 0
      ? homeConfig.sectionOrder
      : (['communities', 'ads', 'tools', 'games'] as HomeSectionKey[]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
      className="space-y-3.5"
    >
      {/* Fallback quick button to Chat if admin hid the Communities card */}
      {!homeConfig.showCommunities && (
        <div className="ui-card p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-[#1D9BF0]/15 text-[#1D9BF0] flex items-center justify-center shrink-0">
              <MessageCircle className="w-4.5 h-4.5" strokeWidth={2.4} />
            </span>
            <p className="text-[13.5px] font-bold text-[#111315] truncate">
              Chat en direct & communautés
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenCommunityChat('general', null)}
            className="h-9 px-4 rounded-full bg-[#111315] text-white text-[12.5px] font-bold hover:bg-[#272A2E] cursor-pointer whitespace-nowrap shrink-0"
          >
            Ouvrir {unreadCount > 0 ? `(${unreadCapped ? `${unreadCount}+` : unreadCount})` : ''}
          </button>
        </div>
      )}

      {orderedSections.map((sectionKey) => renderSection(sectionKey))}
    </motion.div>
  );
}
