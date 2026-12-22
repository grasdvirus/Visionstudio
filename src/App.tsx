/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Mail, MapPin } from 'lucide-react';
import {
  auth,
  isVerifiedAdminEmail,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import { fetchPublicPortfolioData } from './services/portfolioService';
import { DEFAULT_HOME_CONFIG, fetchPublicHomeData } from './services/homeService';
import {
  GENERAL_COMMUNITY_ID,
  subscribeChatCommunities,
  subscribeUserJoinedCommunities,
} from './services/communityService';
import {
  subscribePinnedMessages,
  subscribeUnreadMessagesSince,
  subscribeUserChatLikes,
  subscribeUserSavedMessages,
  toMillis,
} from './services/chatService';
import {
  buildDefaultHandle,
  subscribePublicProfile,
  subscribeUserFollowing,
} from './services/profileService';
import { readLastSeenChatMs, writeLastSeenChatMs } from './utils/chatUnread';
import { useTheme } from './hooks/useTheme';
import { readPortfolioCache, writePortfolioCache } from './utils/portfolioCache';
import {
  CATEGORY_SHORT_LABELS,
  type AdBanner,
  type AffiliateCategory,
  type AffiliateLink,
  type ChatCommunity,
  type ChatMessage,
  type HomeConfig,
  type ProjectItem,
  type PublicProfile,
  type SavedMessage,
  type SiteProfile,
  type SocialLink,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { ProfileOverviewCard } from './components/ProfileOverviewCard';
import { StoriesStrip } from './components/StoriesStrip';
import { FeaturedToolsCarousel } from './components/FeaturedToolsCarousel';
import { AffiliateFeedCard } from './components/AffiliateFeedCard';
import { ProjectFeedCard } from './components/ProjectFeedCard';
import { RightDiscoveryPanel } from './components/RightDiscoveryPanel';
import { ProjectLightbox } from './components/ProjectLightbox';
import { AdminConsole } from './components/AdminConsole';
import { LiquidGlassMenu } from './components/LiquidGlassMenu';
import { HomeFeedSection } from './components/HomeFeedSection';
import { ChatFullPage } from './components/ChatFullPage';
import { MemberProfileModal, type MemberModalTarget } from './components/MemberProfileModal';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { EDITORIAL_EASE } from './components/MotionPrimitives';

type FeedTab = 'accueil' | 'outils' | 'game' | 'apropos';

const FEED_TABS: Array<{ key: FeedTab; label: string }> = [
  { key: 'accueil', label: 'Accueil' },
  { key: 'outils', label: 'Outils' },
  { key: 'game', label: 'Game' },
  { key: 'apropos', label: 'À propos' },
];

const CATEGORY_OPTIONS: Array<{ key: 'all' | AffiliateCategory; label: string }> = [
  { key: 'all', label: 'Tous' },
  { key: 'ia', label: CATEGORY_SHORT_LABELS.ia },
  { key: 'saas', label: CATEGORY_SHORT_LABELS.saas },
  { key: 'dev', label: CATEGORY_SHORT_LABELS.dev },
  { key: 'creation', label: CATEGORY_SHORT_LABELS.creation },
  { key: 'autre', label: CATEGORY_SHORT_LABELS.autre },
];

function PortfolioApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const initialCache = useMemo(() => readPortfolioCache(), []);
  const [profile, setProfile] = useState<SiteProfile | null>(() => initialCache?.profile ?? null);
  const [affiliateLinks, setAffiliateLinks] = useState<AffiliateLink[]>(
    () => initialCache?.affiliateLinks ?? [],
  );
  const [projects, setProjects] = useState<ProjectItem[]>(() => initialCache?.projects ?? []);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(
    () => initialCache?.socialLinks ?? [],
  );
  const [loading, setLoading] = useState(() => initialCache === null);

  const [activeTab, setActiveTab] = useState<FeedTab>('accueil');
  const [selectedCategory, setSelectedCategory] = useState<'all' | AffiliateCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showGlassMenu, setShowGlassMenu] = useState(false);
  const [showChatPage, setShowChatPage] = useState(false);
  const [chatInitialTab, setChatInitialTab] = useState<'recent' | 'saved'>('recent');
  const [activeCommunityId, setActiveCommunityId] = useState<string>(GENERAL_COMMUNITY_ID);

  const [homeConfig, setHomeConfig] = useState<HomeConfig>(DEFAULT_HOME_CONFIG);
  const [adBanners, setAdBanners] = useState<AdBanner[]>([]);
  const [communities, setCommunities] = useState<ChatCommunity[]>([]);
  const [joinedCommunityIds, setJoinedCommunityIds] = useState<Set<string>>(() => new Set());

  const { themeMode, setThemeMode } = useTheme();
  const [pinnedMessages, setPinnedMessages] = useState<ChatMessage[]>([]);
  const [unreadSinceMs, setUnreadSinceMs] = useState<number | null>(() => {
    const stored = readLastSeenChatMs();
    if (stored === null) {
      const now = Date.now();
      writeLastSeenChatMs(now);
      return now;
    }
    return stored;
  });
  const [unreadMessages, setUnreadMessages] = useState<ChatMessage[]>([]);
  const [unreadCapped, setUnreadCapped] = useState(false);
  const [likedIds, setLikedIds] = useState<Set<string>>(() => new Set());
  const [savedMessages, setSavedMessages] = useState<SavedMessage[]>([]);
  const [myPublicProfile, setMyPublicProfile] = useState<PublicProfile | null>(null);
  const [followingIds, setFollowingIds] = useState<Set<string>>(() => new Set());
  const [memberModalTarget, setMemberModalTarget] = useState<MemberModalTarget | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const isAuthenticatedAdmin = isVerifiedAdminEmail(user);
  const savedIds = useMemo(
    () => new Set(savedMessages.map((item) => item.messageId)),
    [savedMessages],
  );
  const unreadCount = useMemo(() => {
    if (!unreadSinceMs) return 0;
    return unreadMessages.filter((m) => !user || m.authorUid !== user.uid).length;
  }, [unreadMessages, unreadSinceMs, user]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  const loadPublicData = useCallback(async () => {
    try {
      const [portfolioResult, homeResult] = await Promise.allSettled([
        fetchPublicPortfolioData(),
        fetchPublicHomeData(),
      ]);
      if (portfolioResult.status === 'fulfilled') {
        const data = portfolioResult.value;
        setProfile(data.profile);
        setAffiliateLinks(data.affiliateLinks);
        setProjects(data.projects);
        setSocialLinks(data.socialLinks);
        if (
          data.hasCloudProfile ||
          data.hasCloudLinks ||
          data.hasCloudProjects ||
          data.hasCloudSocials
        ) {
          writePortfolioCache({
            profile: data.profile,
            affiliateLinks: data.affiliateLinks,
            projects: data.projects,
            socialLinks: data.socialLinks,
          });
        }
      } else {
        console.error('Error loading portfolio data:', portfolioResult.reason);
      }
      if (homeResult.status === 'fulfilled') {
        setHomeConfig(homeResult.value.homeConfig);
        setAdBanners(homeResult.value.adBanners);
      } else {
        console.error('Error loading home data:', homeResult.reason);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    void loadPublicData();
    return unsubscribe;
  }, [loadPublicData]);

  useEffect(() => {
    const unsubPinned = subscribePinnedMessages((items) => {
      setPinnedMessages(items);
    });
    const unsubCommunities = subscribeChatCommunities((items) => {
      setCommunities(items);
    });
    return () => {
      unsubPinned();
      unsubCommunities();
    };
  }, []);

  useEffect(() => {
    if (!unreadSinceMs) {
      setUnreadMessages([]);
      setUnreadCapped(false);
      return;
    }
    const unsub = subscribeUnreadMessagesSince(unreadSinceMs, (items, capped) => {
      setUnreadMessages(items);
      setUnreadCapped(capped);
    });
    return unsub;
  }, [unreadSinceMs]);

  const handleMarkAllRead = useCallback(() => {
    const newestFromUnread = unreadMessages.reduce(
      (max, m) => Math.max(max, toMillis(m.createdAt)),
      0,
    );
    const nextMs = Math.max(Date.now(), newestFromUnread);
    writeLastSeenChatMs(nextMs);
    setUnreadMessages([]);
    setUnreadCapped(false);
    setUnreadSinceMs(nextMs);
  }, [unreadMessages]);

  useEffect(() => {
    if (!user?.uid || !user.emailVerified) {
      setLikedIds(new Set());
      setSavedMessages([]);
      setMyPublicProfile(null);
      setFollowingIds(new Set());
      setJoinedCommunityIds(new Set());
      return;
    }
    const unsubLikes = subscribeUserChatLikes(user.uid, (nextSet) => {
      setLikedIds(nextSet);
    });
    const unsubSaved = subscribeUserSavedMessages(user.uid, (items) => {
      setSavedMessages(items);
    });
    const unsubMyProfile = subscribePublicProfile(user.uid, (prof) => {
      setMyPublicProfile(prof);
    });
    const unsubFollowing = subscribeUserFollowing(user.uid, (ids) => {
      setFollowingIds(ids);
    });
    const unsubJoined = subscribeUserJoinedCommunities(user.uid, (ids) => {
      setJoinedCommunityIds(ids);
    });
    return () => {
      unsubLikes();
      unsubSaved();
      unsubMyProfile();
      unsubFollowing();
      unsubJoined();
    };
  }, [user?.uid, user?.emailVerified]);

  useEffect(() => {
    const baseTitle = profile?.brandName
      ? `${profile.brandName} — Portfolio & Outils Recommandés`
      : 'Portfolio & Outils Recommandés';
    document.title =
      unreadCount > 0 ? `(${unreadCapped ? `${unreadCount}+` : unreadCount}) ${baseTitle}` : baseTitle;
  }, [profile?.brandName, unreadCount, unreadCapped]);

  const handleUserSignIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      notify('Connecté avec Google.');
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      notify('Connexion Google impossible sur ce navigateur.');
    }
  }, [notify]);

  const handleUserSignOut = useCallback(async () => {
    try {
      await signOutUser();
      notify('Déconnecté.');
    } catch {
      notify('Impossible de se déconnecter.');
    }
  }, [notify]);

  const creatorHandle = useMemo(() => {
    const source = profile?.brandName || '';
    return (
      source
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '') || 'portfolio'
    );
  }, [profile?.brandName]);

  const availableCategories = useMemo(() => {
    const present = new Set(affiliateLinks.map((item) => item.category));
    return CATEGORY_OPTIONS.filter((opt) => opt.key === 'all' || present.has(opt.key));
  }, [affiliateLinks]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return affiliateLinks.filter((link) => {
      if (selectedCategory !== 'all' && link.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        link.title.toLowerCase().includes(q) ||
        link.description.toLowerCase().includes(q) ||
        link.providerDomain.toLowerCase().includes(q) ||
        (link.offerLabel && link.offerLabel.toLowerCase().includes(q))
      );
    });
  }, [affiliateLinks, selectedCategory, searchQuery]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tools.some((t) => t.toLowerCase().includes(q)),
    );
  }, [projects, searchQuery]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify('Lien du portfolio copié.');
    } catch {
      notify('Copie du lien impossible.');
    }
  };

  const scrollToNewsletter = () => {
    if (showChatPage) {
      setShowChatPage(false);
      window.setTimeout(() => {
        const el = document.getElementById('newsletter');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      return;
    }
    const el = document.getElementById('newsletter');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleResetHome = () => {
    setShowChatPage(false);
    setActiveTab('accueil');
    setSelectedCategory('all');
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (cat: 'all' | AffiliateCategory) => {
    setSelectedCategory(cat);
    if (activeTab !== 'outils') {
      setActiveTab('outils');
    }
  };

  const openFullChat = (tab: 'recent' | 'saved', communityId?: string) => {
    if (communityId) {
      setActiveCommunityId(communityId);
    }
    setChatInitialTab(tab);
    setShowChatPage(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCommunityChat = useCallback((communityId: string) => {
    setActiveCommunityId(communityId || GENERAL_COMMUNITY_ID);
    setChatInitialTab('recent');
    setShowChatPage(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleOpenMyProfile = useCallback(() => {
    if (!user) {
      void handleUserSignIn();
      return;
    }
    setMemberModalTarget({
      userId: user.uid,
      fallbackName: myPublicProfile?.displayName || user.displayName || 'Membre',
      fallbackHandle: myPublicProfile?.handle || buildDefaultHandle(user),
      fallbackPhotoUrl: myPublicProfile?.photoUrl || user.photoURL || '',
      fallbackVerified: isAuthenticatedAdmin,
      startInEdit: true,
    });
  }, [user, myPublicProfile, isAuthenticatedAdmin, handleUserSignIn]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="ui-backdrop min-h-screen text-[#111315]">
        {showAdmin ? (
          <AdminConsole
            user={user}
            authReady={authReady}
            onClose={() => setShowAdmin(false)}
            onPublicDataChanged={loadPublicData}
            onNotify={notify}
          />
        ) : showChatPage ? (
          <ChatFullPage
            user={user}
            myPublicProfile={myPublicProfile}
            activeCommunityId={activeCommunityId}
            communities={communities}
            joinedCommunityIds={joinedCommunityIds}
            onSelectCommunity={setActiveCommunityId}
            pinnedMessages={pinnedMessages}
            unreadCount={unreadCount}
            unreadCapped={unreadCapped}
            unreadSinceMs={unreadSinceMs}
            onMarkAllRead={handleMarkAllRead}
            followingIds={followingIds}
            likedIds={likedIds}
            savedMessages={savedMessages}
            savedIds={savedIds}
            initialTab={chatInitialTab}
            onBack={() => setShowChatPage(false)}
            onSignIn={handleUserSignIn}
            onSignOut={handleUserSignOut}
            onOpenMemberProfile={setMemberModalTarget}
            onNotify={notify}
          />
        ) : !profile ? (
          <main className="w-full max-w-[1800px] mx-auto px-2.5 sm:px-3.5 lg:px-4 pt-3 pb-14">
            <div className="h-11 rounded-full bg-white/80 border border-[#E5E9EE] mb-4 animate-pulse" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-4 items-start">
              <div className="lg:col-span-3 space-y-3.5 hidden lg:block">
                <div className="ui-card h-36 animate-pulse" />
                <div className="ui-card h-48 animate-pulse" />
              </div>
              <div className="lg:col-span-6 space-y-3.5">
                <div className="ui-card h-60 animate-pulse" />
                <div className="ui-card h-12 animate-pulse" />
                <div className="ui-card h-44 animate-pulse" />
              </div>
              <div className="lg:col-span-3 space-y-3.5">
                <div className="ui-card h-32 animate-pulse" />
                <div className="ui-card h-56 animate-pulse" />
              </div>
            </div>
          </main>
        ) : (
          <>
            <Navbar
              brandName={profile.brandName}
              creatorHandle={creatorHandle}
              isAuthenticatedAdmin={isAuthenticatedAdmin}
              themeMode={themeMode}
              onThemeChange={setThemeMode}
              onShareClick={handleShare}
              onAdminClick={() => setShowAdmin(true)}
              onHomeClick={handleResetHome}
            />

            <main className="w-full max-w-[1800px] mx-auto px-2.5 sm:px-3.5 lg:px-4 pt-2 pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 lg:gap-4 items-start">
                {/* LEFT COLUMN: Quick-access stories + compact About */}
                <div className="lg:col-span-3 space-y-3.5 lg:sticky lg:top-16 order-2 lg:order-1">
                  <StoriesStrip links={affiliateLinks} />

                  <section className="ui-card p-4 hidden lg:block">
                    <h2 className="font-display text-[15.5px] font-bold text-[#111315]">
                      À propos
                    </h2>
                    <p className="mt-2 text-[13.5px] font-bold text-[#565F6B] leading-relaxed line-clamp-6">
                      {profile.bioExtended}
                    </p>
                    {profile.location && (
                      <p className="mt-3 flex items-center gap-1.5 text-[12.5px] font-bold text-[#565F6B]">
                        <MapPin className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                        <span className="truncate">{profile.location}</span>
                      </p>
                    )}
                    {profile.contactEmail && (
                      <a
                        href={`mailto:${profile.contactEmail}`}
                        className="mt-2 flex items-center gap-1.5 text-[12.5px] font-bold text-[#111315] hover:underline"
                      >
                        <Mail className="w-4 h-4 text-[#565F6B] shrink-0" strokeWidth={2.2} />
                        <span className="truncate">{profile.contactEmail}</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('apropos')}
                      className="mt-3.5 w-full h-10 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-[13px] font-bold text-[#111315] hover:bg-[#111315] hover:text-white transition-colors cursor-pointer"
                    >
                      Lire la bio complète
                    </button>
                  </section>
                </div>

                {/* CENTER COLUMN: Hero Profile Overview + Pill Tabs + Feed / Live Chat */}
                <div className="lg:col-span-6 space-y-3.5 order-1 lg:order-2 min-w-0">
                  <ProfileOverviewCard
                    profile={profile}
                    linksCount={affiliateLinks.length}
                    projectsCount={projects.length}
                    onPrimaryAction={() => setActiveTab('outils')}
                    onNewsletterAction={scrollToNewsletter}
                    onOpenGlassMenu={() => setShowGlassMenu(true)}
                  />

                  {/* Rounded Pill Tab Switcher with Luminous LED Border */}
                  <div className="led-tabs-shell">
                    <div
                      role="tablist"
                      aria-label="Sections du site"
                      className="led-tabs-inner p-1.5 flex items-center justify-between gap-1 overflow-x-auto no-scrollbar"
                    >
                      {FEED_TABS.map((t) => {
                        const active = activeTab === t.key;
                        return (
                          <button
                            key={t.key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setActiveTab(t.key)}
                            className={`relative flex-1 min-w-[74px] h-10 px-3 rounded-full text-[13px] sm:text-[13.5px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              active ? 'text-white' : 'text-[#565F6B] hover:text-[#111315]'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="mainProfileFeedTab"
                                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                className="absolute inset-0 rounded-full bg-[#111315]"
                              />
                            )}
                            <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                              <span>{t.label}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Tab Content */}
                  <AnimatePresence mode="wait">
                    {activeTab === 'accueil' ? (
                      <motion.div
                        key="tab-accueil"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                      >
                        <HomeFeedSection
                          homeConfig={homeConfig}
                          adBanners={adBanners}
                          affiliateLinks={affiliateLinks}
                          projects={projects}
                          communities={communities}
                          joinedCommunityIds={joinedCommunityIds}
                          unreadCount={unreadCount}
                          unreadCapped={unreadCapped}
                          creatorName={profile.creatorName}
                          creatorAvatar={profile.heroImageUrl}
                          brandName={profile.brandName}
                          user={user}
                          onSignIn={handleUserSignIn}
                          onOpenCommunityChat={openCommunityChat}
                          onSelectGame={setSelectedProject}
                          onGoToolsTab={() => setActiveTab('outils')}
                          onGoGamesTab={() => setActiveTab('game')}
                          onNotify={notify}
                        />
                      </motion.div>
                    ) : activeTab === 'apropos' ? (
                      <motion.section
                        key="tab-apropos"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                        className="ui-card p-5 space-y-4"
                      >
                        <div>
                          <h2 className="font-display text-[17px] sm:text-[19px] font-bold text-[#111315]">
                            À propos de {profile.creatorName}
                          </h2>
                          <p className="text-[13px] font-bold text-[#565F6B] mt-0.5">
                            {profile.roleHeadline}
                          </p>
                        </div>
                        <p className="text-[14px] sm:text-[14.5px] font-bold leading-relaxed text-[#2A2F35] whitespace-pre-line">
                          {profile.bioExtended}
                        </p>
                        {profile.metrics && profile.metrics.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                            {profile.metrics.slice(0, 4).map((m, idx) => (
                              <div key={idx} className="ui-card-soft p-3 text-center">
                                <p className="font-display text-[18px] font-bold text-[#111315] tabular-nums">
                                  {m.value}
                                </p>
                                <p className="text-[12px] font-bold text-[#565F6B] mt-0.5">{m.label}</p>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="pt-3 border-t border-[#EAEEF2] space-y-1.5">
                          <p className="text-[13px] font-bold text-[#111315]">
                            Transparence affiliation
                          </p>
                          <p className="text-[12.5px] font-bold text-[#565F6B] leading-relaxed">
                            {profile.affiliationDisclosure}
                          </p>
                        </div>
                      </motion.section>
                    ) : (
                      <motion.div
                        key={`tab-${activeTab}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
                        className="space-y-3.5"
                      >
                        {activeTab === 'outils' && (
                          <FeaturedToolsCarousel links={affiliateLinks} />
                        )}

                        {loading ? (
                          <div className="space-y-3.5">
                            {[1, 2, 3].map((n) => (
                              <div key={n} className="ui-card p-5 animate-pulse space-y-2.5">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-full bg-[#F4F6F8]" />
                                  <div className="space-y-1.5 flex-1">
                                    <div className="h-3.5 w-32 rounded-full bg-[#F4F6F8]" />
                                    <div className="h-3 w-20 rounded-full bg-[#F4F6F8]" />
                                  </div>
                                </div>
                                <div className="h-3.5 w-full rounded-full bg-[#F4F6F8]" />
                                <div className="h-3.5 w-2/3 rounded-full bg-[#F4F6F8]" />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <>
                            {activeTab === 'outils' && (
                              <>
                                {filteredLinks.length === 0 ? (
                                  <div className="ui-card p-8 text-center">
                                    <p className="font-display text-[16px] font-bold text-[#111315]">
                                      Aucun outil trouvé
                                    </p>
                                    <p className="text-[13.5px] font-bold text-[#565F6B] mt-1">
                                      Modifiez votre recherche ou choisissez une autre catégorie.
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedCategory('all');
                                        setSearchQuery('');
                                      }}
                                      className="mt-4 h-10 px-5 rounded-full bg-[#111315] text-white text-[13px] font-bold cursor-pointer"
                                    >
                                      Réinitialiser
                                    </button>
                                  </div>
                                ) : (
                                  <AnimatePresence mode="popLayout" initial={false}>
                                    {filteredLinks.map((link, idx) => (
                                      <AffiliateFeedCard
                                        key={link.id}
                                        link={link}
                                        creatorName={profile.creatorName}
                                        creatorAvatar={profile.heroImageUrl}
                                        index={idx}
                                        onNotify={notify}
                                      />
                                    ))}
                                  </AnimatePresence>
                                )}
                              </>
                            )}

                            {activeTab === 'game' &&
                              (filteredProjects.length > 0 ? (
                                <AnimatePresence mode="popLayout" initial={false}>
                                  {filteredProjects.map((project, idx) => (
                                    <ProjectFeedCard
                                      key={project.id}
                                      project={project}
                                      creatorAvatar={profile.heroImageUrl}
                                      brandName={profile.brandName}
                                      index={idx}
                                      onSelect={setSelectedProject}
                                    />
                                  ))}
                                </AnimatePresence>
                              ) : (
                                <div className="ui-card p-8 text-center">
                                  <p className="font-display text-[16px] font-bold text-[#111315]">
                                    Aucun jeu ne correspond
                                  </p>
                                </div>
                              ))}
                          </>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* RIGHT COLUMN: Search + Category pills + Social Follow list + Newsletter + PVL */}
                <div className="lg:col-span-3 lg:sticky lg:top-16 order-3">
                  <RightDiscoveryPanel
                    profile={profile}
                    socialLinks={socialLinks}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    selectedCategory={selectedCategory}
                    availableCategories={availableCategories}
                    onSelectCategory={handleSelectCategory}
                    isAuthenticatedAdmin={isAuthenticatedAdmin}
                    onOpenAdmin={() => setShowAdmin(true)}
                    onNotify={notify}
                  />
                </div>
              </div>
            </main>

            <ProjectLightbox
              project={selectedProject}
              onClose={() => setSelectedProject(null)}
            />
          </>
        )}
      </div>

      <LiquidGlassMenu
        open={showGlassMenu}
        user={user}
        onClose={() => setShowGlassMenu(false)}
        onGoHome={() => {
          setShowChatPage(false);
          setActiveTab('accueil');
        }}
        onGoTools={() => {
          setShowChatPage(false);
          setActiveTab('outils');
        }}
        onGoProjects={() => {
          setShowChatPage(false);
          setActiveTab('game');
        }}
        onGoChat={() => openCommunityChat(GENERAL_COMMUNITY_ID)}
        onGoSavedChat={() => openFullChat('saved', GENERAL_COMMUNITY_ID)}
        onGoAbout={() => {
          setShowChatPage(false);
          setActiveTab('apropos');
        }}
        onGoMyProfile={handleOpenMyProfile}
        onGoNewsletter={scrollToNewsletter}
        onShare={handleShare}
        onSignIn={handleUserSignIn}
        onSignOut={handleUserSignOut}
      />

      <MemberProfileModal
        target={memberModalTarget}
        currentUser={user}
        followingIds={followingIds}
        onClose={() => setMemberModalTarget(null)}
        onSignIn={handleUserSignIn}
        onNotify={notify}
      />

      <ScrollToTopButton />

      <AnimatePresence>
        {toast && (
          <motion.div
            key="toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#111315] text-white text-[13px] font-bold shadow-xl whitespace-nowrap"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortfolioApp />
    </ErrorBoundary>
  );
}
