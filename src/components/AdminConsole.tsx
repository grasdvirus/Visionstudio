import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ArrowLeft, Database, LogOut, RefreshCw } from 'lucide-react';
import {
  isVerifiedAdminEmail,
  signInWithGoogle,
  signOutUser,
} from '../lib/firebase';
import {
  fetchAdminAllData,
  seedDemoContent,
} from '../services/portfolioService';
import { DEFAULT_HOME_CONFIG, fetchAdminHomeData } from '../services/homeService';
import { DEFAULT_PROFILE } from '../data/defaultContent';
import {
  ADMIN_EMAIL,
  type AdBanner,
  type AffiliateLink,
  type HomeConfig,
  type NewsletterSubscriber,
  type ProjectItem,
  type SiteProfile,
  type SocialLink,
} from '../types';
import { AdminHomeTab } from './admin/AdminHomeTab';
import { AdminAdsTab } from './admin/AdminAdsTab';
import { AdminLinksTab } from './admin/AdminLinksTab';
import { AdminProjectsTab } from './admin/AdminProjectsTab';
import { AdminProfileTab } from './admin/AdminProfileTab';
import { AdminSocialsTab } from './admin/AdminSocialsTab';
import { AdminNewsletterTab } from './admin/AdminNewsletterTab';

interface AdminConsoleProps {
  user: User | null;
  authReady: boolean;
  onClose: () => void;
  onPublicDataChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

type AdminTab = 'home' | 'ads' | 'links' | 'projects' | 'profile' | 'socials' | 'newsletter';

export function AdminConsole({
  user,
  authReady,
  onClose,
  onPublicDataChanged,
  onNotify,
}: AdminConsoleProps) {
  const [tab, setTab] = useState<AdminTab>('home');
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [homeConfig, setHomeConfig] = useState<HomeConfig>(DEFAULT_HOME_CONFIG);
  const [adBanners, setAdBanners] = useState<AdBanner[]>([]);
  const [profile, setProfile] = useState<SiteProfile | null>(null);
  const [links, setLinks] = useState<AffiliateLink[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [socials, setSocials] = useState<SocialLink[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);

  const isAdmin = isVerifiedAdminEmail(user);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [data, homeData] = await Promise.all([
        fetchAdminAllData(),
        fetchAdminHomeData(),
      ]);
      setProfile(data.profile);
      setLinks(data.affiliateLinks);
      setProjects(data.projects);
      setSocials(data.socialLinks);
      setSubscribers(data.subscribers);
      setHomeConfig(homeData.homeConfig);
      setAdBanners(homeData.adBanners);
      setHasLoaded(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Impossible de charger les données administrateur.',
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAdminData();
    }
  }, [authReady, isAdmin, loadAdminData]);

  const handleRefreshAll = async () => {
    await loadAdminData();
    await onPublicDataChanged();
  };

  const handleSignIn = async () => {
    setAuthLoading(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'La connexion Google a été annulée ou refusée.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    onNotify('Déconnexion effectuée.');
  };

  const handleSeedDemo = async () => {
    if (!user) return;
    setSeeding(true);
    setErrorMsg(null);
    try {
      const result = await seedDemoContent(user.uid);
      if (result.created > 0) {
        onNotify(`${result.created} élément(s) initial(aux) enregistré(s) en ligne.`);
      } else {
        onNotify('Les données de départ existent déjà en ligne.');
      }
      await handleRefreshAll();
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Erreur lors de l’initialisation des données.',
      );
    } finally {
      setSeeding(false);
    }
  };

  const isDatabaseEmpty =
    !profile && links.length === 0 && projects.length === 0 && socials.length === 0;

  return (
    <div className="min-h-screen text-[#111315]">
      <header className="sticky top-0 z-40 px-4 pt-3 pb-2">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-4 rounded-full bg-white/92 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.04)] inline-flex items-center gap-2 text-sm font-semibold text-[#111315] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Portfolio</span>
          </button>

          <div className="h-11 px-5 rounded-full bg-white/92 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.04)] flex items-center">
            <span className="font-display text-sm font-bold text-[#111315] whitespace-nowrap">
              Administration
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="h-11 px-4 rounded-full bg-white/92 backdrop-blur-md border border-[#E5E9EE] inline-flex items-center gap-1.5 text-xs font-semibold text-[#565F6B] hover:text-[#111315] cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Déconnexion</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
        {!authReady ? (
          <div className="ui-card p-8 text-center text-sm text-[#7C8591]">
            Vérification de la session...
          </div>
        ) : !user ? (
          <div className="ui-card max-w-md mx-auto p-8 sm:p-10 text-center">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#111315]">
              Connexion administrateur
            </h1>
            <p className="mt-3 text-sm text-[#565F6B] leading-relaxed">
              Connectez-vous avec votre compte Google autorisé ({ADMIN_EMAIL}) pour gérer votre
              Accueil, vos publicités, liens d’affiliation, jeux (Game), réseaux sociaux et abonnés.
            </p>
            <button
              type="button"
              disabled={authLoading}
              onClick={handleSignIn}
              className="mt-6 w-full h-11 rounded-full bg-[#111315] text-white text-sm font-semibold hover:bg-[#272A2E] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {authLoading ? 'Connexion...' : 'Se connecter avec Google'}
            </button>
            {errorMsg && (
              <p className="mt-4 text-xs text-[#991B1B]" role="alert">
                {errorMsg}
              </p>
            )}
          </div>
        ) : !isAdmin ? (
          <div className="ui-card max-w-md mx-auto p-8 text-center">
            <h1 className="font-display text-xl font-bold text-[#111315]">
              Accès non autorisé
            </h1>
            <p className="mt-3 text-sm text-[#565F6B] leading-relaxed">
              Vous êtes connecté avec <span className="font-mono text-xs">{user.email}</span>. Seul le
              compte administrateur vérifié (<span className="font-mono text-xs">{ADMIN_EMAIL}</span>)
              peut modifier ce portfolio.
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-6 px-5 py-2.5 rounded-full bg-[#111315] text-white text-xs font-semibold hover:bg-[#272A2E] transition-colors cursor-pointer"
            >
              Changer de compte
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {errorMsg && (
              <div
                role="alert"
                className="ui-card px-5 py-3.5 border-rose-200 bg-rose-50/90 text-xs font-bold text-[#991B1B]"
              >
                {errorMsg}
              </div>
            )}

            {hasLoaded && !loading && !errorMsg && isDatabaseEmpty && (
              <div className="ui-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold text-[#111315]">
                    Votre base en ligne est prête et encore vide
                  </p>
                  <p className="text-xs text-[#565F6B] mt-1">
                    Importez le contenu de départ en un clic, puis remplacez chaque lien par vos
                    propres URLs d’affiliation.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedDemo}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#111315] text-white text-xs font-semibold hover:bg-[#272A2E] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Database className="w-4 h-4" />
                  <span>{seeding ? 'Import...' : 'Charger le contenu de démo'}</span>
                </button>
              </div>
            )}

            <div className="ui-card p-3 flex flex-wrap items-center justify-between gap-3">
              <nav
                aria-label="Sections d'administration"
                className="flex flex-wrap items-center gap-1.5"
              >
                {(
                  [
                    { key: 'home', label: 'Accueil' },
                    { key: 'ads', label: `Publicités (${adBanners.length})` },
                    { key: 'links', label: `Liens (${links.length})` },
                    { key: 'projects', label: `Game (${projects.length})` },
                    { key: 'profile', label: 'Profil' },
                    { key: 'socials', label: `Réseaux (${socials.length})` },
                    { key: 'newsletter', label: `Newsletter (${subscribers.length})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key)}
                    className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      tab === item.key
                        ? 'bg-[#111315] text-white'
                        : 'text-[#7C8591] hover:bg-[#F4F6F8] hover:text-[#111315]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>

              <button
                type="button"
                disabled={loading}
                onClick={handleRefreshAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F4F6F8] text-xs font-semibold text-[#111315] hover:bg-[#E5E9EE] cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Actualiser</span>
              </button>
            </div>

            {errorMsg && (
              <div className="ui-card p-4 border-[#991B1B]/30 text-xs text-[#991B1B] break-all">
                {errorMsg}
              </div>
            )}

            <div className="ui-card p-6 sm:p-8">
              {loading ? (
                <div className="py-10 space-y-4 animate-pulse">
                  <div className="h-6 w-48 rounded-full bg-[#F4F6F8]" />
                  <div className="h-16 w-full rounded-2xl bg-[#F4F6F8]" />
                  <div className="h-16 w-full rounded-2xl bg-[#F4F6F8]" />
                </div>
              ) : (
                <>
                  {tab === 'home' && (
                    <AdminHomeTab
                      initialConfig={homeConfig}
                      links={links}
                      projects={projects}
                      adminUid={user.uid}
                      onChanged={handleRefreshAll}
                      onNotify={onNotify}
                    />
                  )}
                  {tab === 'ads' && (
                    <AdminAdsTab
                      ads={adBanners}
                      adminUid={user.uid}
                      onChanged={handleRefreshAll}
                      onNotify={onNotify}
                    />
                  )}
                  {tab === 'links' && (
                    <AdminLinksTab
                      links={links}
                      adminUid={user.uid}
                      onChanged={handleRefreshAll}
                      onNotify={onNotify}
                    />
                  )}
                  {tab === 'projects' && (
                    <AdminProjectsTab
                      projects={projects}
                      adminUid={user.uid}
                      onChanged={handleRefreshAll}
                      onNotify={onNotify}
                    />
                  )}
                  {tab === 'profile' && (
                    <AdminProfileTab
                      initialProfile={profile || DEFAULT_PROFILE}
                      adminUid={user.uid}
                      onChanged={handleRefreshAll}
                      onNotify={onNotify}
                    />
                  )}
                  {tab === 'socials' && (
                    <AdminSocialsTab
                      socials={socials}
                      adminUid={user.uid}
                      onChanged={handleRefreshAll}
                      onNotify={onNotify}
                    />
                  )}
                  {tab === 'newsletter' && (
                    <AdminNewsletterTab
                      subscribers={subscribers}
                      onChanged={handleRefreshAll}
                      onNotify={onNotify}
                    />
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
