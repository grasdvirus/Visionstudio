/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Mail, MapPin } from 'lucide-react';
import { auth, testConnection } from './lib/firebase';
import { fetchPublicPortfolioData } from './services/portfolioService';
import {
  DEFAULT_AFFILIATE_LINKS,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
  DEFAULT_SOCIAL_LINKS,
} from './data/defaultContent';
import {
  CATEGORY_SHORT_LABELS,
  type AffiliateCategory,
  type AffiliateLink,
  type ProjectItem,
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
import { EDITORIAL_EASE } from './components/MotionPrimitives';

type FeedTab = 'tous' | 'outils' | 'projets' | 'apropos';

const FEED_TABS: Array<{ key: FeedTab; label: string }> = [
  { key: 'tous', label: 'Activité' },
  { key: 'outils', label: 'Outils' },
  { key: 'projets', label: 'Projets' },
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

  const [profile, setProfile] = useState<SiteProfile>(DEFAULT_PROFILE);
  const [affiliateLinks, setAffiliateLinks] = useState<AffiliateLink[]>(DEFAULT_AFFILIATE_LINKS);
  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(DEFAULT_SOCIAL_LINKS);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<FeedTab>('tous');
  const [selectedCategory, setSelectedCategory] = useState<'all' | AffiliateCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  const loadPublicData = useCallback(async () => {
    try {
      const data = await fetchPublicPortfolioData();
      setProfile(data.profile);
      setAffiliateLinks(data.affiliateLinks);
      setProjects(data.projects);
      setSocialLinks(data.socialLinks);
    } catch (error) {
      console.error('Error loading portfolio data:', error);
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
    document.title = `${profile.brandName} — Portfolio & Outils Recommandés`;
  }, [profile.brandName]);

  const creatorHandle = useMemo(() => {
    return profile.brandName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '') || 'portfolio';
  }, [profile.brandName]);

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
    const el = document.getElementById('newsletter');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleResetHome = () => {
    setActiveTab('tous');
    setSelectedCategory('all');
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (cat: 'all' | AffiliateCategory) => {
    setSelectedCategory(cat);
    if (activeTab === 'projets' || activeTab === 'apropos') {
      setActiveTab('outils');
    }
  };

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
        ) : (
          <>
            <Navbar
              brandName={profile.brandName}
              creatorHandle={creatorHandle}
              onShareClick={handleShare}
              onAdminClick={() => setShowAdmin(true)}
              onHomeClick={handleResetHome}
            />

            <main className="max-w-[1260px] mx-auto px-4 pt-3 pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* LEFT COLUMN: Quick-access stories + compact About (mirrors left screenshot panel) */}
                <div className="lg:col-span-3 space-y-4 lg:sticky lg:top-20 order-2 lg:order-1">
                  <StoriesStrip links={affiliateLinks} />

                  <section className="ui-card p-5 hidden lg:block">
                    <h2 className="font-display text-[15px] font-bold text-[#111315]">
                      À propos
                    </h2>
                    <p className="mt-2.5 text-xs text-[#565F6B] leading-relaxed line-clamp-6">
                      {profile.bioExtended}
                    </p>
                    {profile.location && (
                      <p className="mt-3.5 flex items-center gap-2 text-xs text-[#7C8591]">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{profile.location}</span>
                      </p>
                    )}
                    {profile.contactEmail && (
                      <a
                        href={`mailto:${profile.contactEmail}`}
                        className="mt-2 flex items-center gap-2 text-xs font-medium text-[#111315] hover:underline"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#7C8591] shrink-0" />
                        <span className="truncate">{profile.contactEmail}</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('apropos')}
                      className="mt-4 w-full py-2 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-xs font-semibold text-[#111315] hover:bg-[#111315] hover:text-white transition-colors cursor-pointer"
                    >
                      Lire la bio complète
                    </button>
                  </section>
                </div>

                {/* CENTER COLUMN: Hero Profile Overview + Pill Tabs + Feed (mirrors center screenshot phone) */}
                <div className="lg:col-span-6 space-y-4 order-1 lg:order-2 min-w-0">
                  <ProfileOverviewCard
                    profile={profile}
                    linksCount={affiliateLinks.length}
                    projectsCount={projects.length}
                    onPrimaryAction={() => setActiveTab('outils')}
                    onNewsletterAction={scrollToNewsletter}
                  />

                  {/* Rounded Pill Tab Switcher (exact mirror of Activity / Post / Tagged / Media) */}
                  <div
                    role="tablist"
                    aria-label="Sections du portfolio"
                    className="ui-card p-1.5 flex items-center justify-between gap-1 overflow-x-auto no-scrollbar"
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
                          className={`relative flex-1 min-w-[76px] h-10 px-4 rounded-full text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active ? 'text-white' : 'text-[#8A939E] hover:text-[#111315]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="mainProfileFeedTab"
                              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                              className="absolute inset-0 rounded-full bg-[#111315]"
                            />
                          )}
                          <span className="relative z-10">{t.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Tab Content */}
                  <AnimatePresence mode="wait">
                    {activeTab === 'apropos' ? (
                      <motion.section
                        key="tab-apropos"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                        className="ui-card p-6 sm:p-7 space-y-5"
                      >
                        <div>
                          <h2 className="font-display text-lg font-bold text-[#111315]">
                            À propos de {profile.creatorName}
                          </h2>
                          <p className="text-xs text-[#7C8591] mt-0.5">{profile.roleHeadline}</p>
                        </div>
                        <p className="text-sm sm:text-[15px] leading-relaxed text-[#2A2F35] whitespace-pre-line">
                          {profile.bioExtended}
                        </p>
                        {profile.metrics && profile.metrics.length > 0 && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                            {profile.metrics.slice(0, 4).map((m, idx) => (
                              <div key={idx} className="ui-card-soft p-3.5 text-center">
                                <p className="font-display text-lg font-bold text-[#111315] tabular-nums">
                                  {m.value}
                                </p>
                                <p className="text-[11px] text-[#7C8591] mt-0.5">{m.label}</p>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="pt-4 border-t border-[#F0F2F5] space-y-2">
                          <p className="text-xs font-semibold text-[#111315]">
                            Transparence affiliation
                          </p>
                          <p className="text-xs text-[#565F6B] leading-relaxed">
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
                        className="space-y-4"
                      >
                        {(activeTab === 'tous' || activeTab === 'outils') && (
                          <FeaturedToolsCarousel links={affiliateLinks} />
                        )}

                        {loading ? (
                          <div className="space-y-4">
                            {[1, 2, 3].map((n) => (
                              <div key={n} className="ui-card p-6 animate-pulse space-y-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-11 h-11 rounded-full bg-[#F4F6F8]" />
                                  <div className="space-y-2 flex-1">
                                    <div className="h-3.5 w-32 rounded-full bg-[#F4F6F8]" />
                                    <div className="h-3 w-24 rounded-full bg-[#F4F6F8]" />
                                  </div>
                                </div>
                                <div className="h-4 w-full rounded-full bg-[#F4F6F8]" />
                                <div className="h-4 w-2/3 rounded-full bg-[#F4F6F8]" />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <>
                            {(activeTab === 'tous' || activeTab === 'outils') && (
                              <>
                                {filteredLinks.length === 0 ? (
                                  <div className="ui-card p-10 text-center">
                                    <p className="font-display text-base font-bold text-[#111315]">
                                      Aucun outil trouvé
                                    </p>
                                    <p className="text-xs text-[#7C8591] mt-1">
                                      Modifiez votre recherche ou choisissez une autre catégorie.
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedCategory('all');
                                        setSearchQuery('');
                                      }}
                                      className="mt-4 px-4 py-2 rounded-full bg-[#111315] text-white text-xs font-semibold cursor-pointer"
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

                            {(activeTab === 'tous' || activeTab === 'projets') &&
                              filteredProjects.length > 0 && (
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
                              )}

                            {activeTab === 'projets' && filteredProjects.length === 0 && (
                              <div className="ui-card p-10 text-center">
                                <p className="font-display text-base font-bold text-[#111315]">
                                  Aucun projet ne correspond
                                </p>
                              </div>
                            )}
                          </>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* RIGHT COLUMN: Search + Category pills + Social Follow list + Newsletter (mirrors right screenshot panel) */}
                <div className="lg:col-span-3 lg:sticky lg:top-20 order-3">
                  <RightDiscoveryPanel
                    profile={profile}
                    socialLinks={socialLinks}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    selectedCategory={selectedCategory}
                    availableCategories={availableCategories}
                    onSelectCategory={handleSelectCategory}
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
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#111315] text-white text-xs font-semibold shadow-xl whitespace-nowrap"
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
