import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Gamepad2,
  Home,
  Megaphone,
  Save,
  Sparkles,
  Users,
} from 'lucide-react';
import { saveHomeConfig } from '../../services/homeService';
import type {
  AffiliateLink,
  HomeConfig,
  HomeSectionKey,
  ProjectItem,
} from '../../types';

interface AdminHomeTabProps {
  initialConfig: HomeConfig;
  links: AffiliateLink[];
  projects: ProjectItem[];
  adminUid: string;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const SECTION_META: Record<
  HomeSectionKey,
  { label: string; description: string; toggleField: keyof Pick<HomeConfig, 'showCommunities' | 'showAds' | 'showTools' | 'showGames'>; icon: typeof Users }
> = {
  communities: {
    label: 'Communautés de chat',
    description: 'Cadre carrousel avec Chat général et cercles d’abonnement.',
    toggleField: 'showCommunities',
    icon: Users,
  },
  ads: {
    label: 'Publicités & bannières',
    description: 'Vos publicités images (diaporama auto) et vidéos (lecture auto).',
    toggleField: 'showAds',
    icon: Megaphone,
  },
  tools: {
    label: 'Outils à la une',
    description: 'Sélection d’outils recommandés affichés dans l’Accueil.',
    toggleField: 'showTools',
    icon: Sparkles,
  },
  games: {
    label: 'Game sélectionnés',
    description: 'Jeux web mis en avant directement sur la page d’Accueil.',
    toggleField: 'showGames',
    icon: Gamepad2,
  },
};

export function AdminHomeTab({
  initialConfig,
  links,
  projects,
  adminUid,
  onChanged,
  onNotify,
}: AdminHomeTabProps) {
  const [config, setConfig] = useState<HomeConfig>(initialConfig);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setConfig(initialConfig);
  }, [initialConfig]);

  const moveSection = (index: number, direction: -1 | 1) => {
    const nextOrder = [...config.sectionOrder];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= nextOrder.length) return;
    [nextOrder[index], nextOrder[targetIndex]] = [nextOrder[targetIndex], nextOrder[index]];
    setConfig((prev) => ({ ...prev, sectionOrder: nextOrder }));
  };

  const toggleSectionVisibility = (
    field: keyof Pick<HomeConfig, 'showCommunities' | 'showAds' | 'showTools' | 'showGames'>,
  ) => {
    setConfig((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const toggleFeaturedLink = (id: string) => {
    setConfig((prev) => {
      const exists = prev.featuredLinkIds.includes(id);
      if (exists) {
        return { ...prev, featuredLinkIds: prev.featuredLinkIds.filter((item) => item !== id) };
      }
      if (prev.featuredLinkIds.length >= 20) return prev;
      return { ...prev, featuredLinkIds: [...prev.featuredLinkIds, id] };
    });
  };

  const toggleFeaturedGame = (id: string) => {
    setConfig((prev) => {
      const exists = prev.featuredGameIds.includes(id);
      if (exists) {
        return { ...prev, featuredGameIds: prev.featuredGameIds.filter((item) => item !== id) };
      }
      if (prev.featuredGameIds.length >= 20) return prev;
      return { ...prev, featuredGameIds: [...prev.featuredGameIds, id] };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      await saveHomeConfig(config, adminUid);
      onNotify('Configuration de l’Accueil enregistrée.');
      await onChanged();
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Impossible d’enregistrer la configuration de l’Accueil.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#111315] inline-flex items-center gap-2">
            <Home className="w-5 h-5" />
            <span>Personnaliser l’Accueil</span>
          </h2>
          <p className="text-xs font-bold text-[#565F6B] mt-1">
            Choisissez librement les blocs affichés, leur ordre et les outils ou jeux mis en avant.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#111315] text-white text-xs font-bold hover:bg-[#272A2E] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Enregistrement...' : 'Enregistrer l’Accueil'}</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border border-[#991B1B]/25 bg-[#991B1B]/5 px-4 py-3 text-xs font-bold text-[#991B1B]"
        >
          {errorMsg}
        </div>
      )}

      {/* Title & Subtitle */}
      <div className="rounded-2xl bg-[#F4F6F8] border border-[#E5E9EE] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="space-y-1.5 block">
          <span className="text-xs font-bold text-[#111315]">Titre de la section</span>
          <input
            type="text"
            maxLength={80}
            value={config.title}
            onChange={(e) => setConfig((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Accueil"
            className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#E5E9EE] text-xs font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
          />
        </label>
        <label className="space-y-1.5 block">
          <span className="text-xs font-bold text-[#111315]">Sous-titre</span>
          <input
            type="text"
            maxLength={200}
            value={config.subtitle}
            onChange={(e) => setConfig((prev) => ({ ...prev, subtitle: e.target.value }))}
            placeholder="Communautés, publicités, outils et jeux web."
            className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#E5E9EE] text-xs font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
          />
        </label>
      </div>

      {/* Sections Visibility & Ordering */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-[#111315]">Blocs visibles & ordre d’affichage</h3>
        <div className="space-y-2">
          {config.sectionOrder.map((key, idx) => {
            const meta = SECTION_META[key];
            const Icon = meta.icon;
            const visible = Boolean(config[meta.toggleField]);
            return (
              <div
                key={key}
                className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                  visible
                    ? 'bg-white border-[#E5E9EE]'
                    : 'bg-[#F4F6F8] border-[#E5E9EE] opacity-75'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] flex items-center justify-center shrink-0 text-[#111315]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-[#111315] truncate">
                      {idx + 1}. {meta.label}
                    </p>
                    <p className="text-[11px] font-bold text-[#565F6B] truncate">
                      {meta.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSection(idx, -1)}
                    aria-label={`Monter ${meta.label}`}
                    className="w-8 h-8 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] flex items-center justify-center text-[#111315] disabled:opacity-35 hover:bg-[#E5E9EE] cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === config.sectionOrder.length - 1}
                    onClick={() => moveSection(idx, 1)}
                    aria-label={`Descendre ${meta.label}`}
                    className="w-8 h-8 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] flex items-center justify-center text-[#111315] disabled:opacity-35 hover:bg-[#E5E9EE] cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSectionVisibility(meta.toggleField)}
                    className={`h-8 px-3 rounded-full text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      visible
                        ? 'bg-[#111315] text-white'
                        : 'bg-[#F4F6F8] border border-[#E5E9EE] text-[#565F6B]'
                    }`}
                  >
                    {visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{visible ? 'Affiché' : 'Masqué'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Featured Tools Selection */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold text-[#111315]">
            Outils à afficher dans l’Accueil ({config.featuredLinkIds.length})
          </h3>
          <span className="text-[11px] font-bold text-[#565F6B]">
            Laisser vide = sélection automatique (jusqu’à 3 outils)
          </span>
        </div>

        {links.length === 0 ? (
          <p className="text-xs font-bold text-[#565F6B] bg-[#F4F6F8] rounded-2xl p-4">
            Aucun outil enregistré pour le moment.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {links.map((link) => {
              const selected = config.featuredLinkIds.includes(link.id);
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => toggleFeaturedLink(link.id)}
                  className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#111315] border-[#111315] text-white'
                      : 'bg-white border-[#E5E9EE] text-[#111315] hover:bg-[#F4F6F8]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{link.title}</p>
                    <p
                      className={`text-[11px] font-bold truncate ${
                        selected ? 'text-white/75' : 'text-[#565F6B]'
                      }`}
                    >
                      {link.providerDomain}
                      {!link.published ? ' · Brouillon' : ''}
                    </p>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                      selected
                        ? 'bg-[#1D9BF0] border-[#1D9BF0] text-white'
                        : 'border-[#D5DCE3] text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Featured Games Selection */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold text-[#111315]">
            Game à afficher dans l’Accueil ({config.featuredGameIds.length})
          </h3>
          <span className="text-[11px] font-bold text-[#565F6B]">
            Laisser vide = sélection automatique (3 premiers jeux)
          </span>
        </div>

        {projects.length === 0 ? (
          <p className="text-xs font-bold text-[#565F6B] bg-[#F4F6F8] rounded-2xl p-4">
            Aucun jeu enregistré pour le moment.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {projects.map((game) => {
              const selected = config.featuredGameIds.includes(game.id);
              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => toggleFeaturedGame(game.id)}
                  className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#111315] border-[#111315] text-white'
                      : 'bg-white border-[#E5E9EE] text-[#111315] hover:bg-[#F4F6F8]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{game.title}</p>
                    <p
                      className={`text-[11px] font-bold truncate ${
                        selected ? 'text-white/75' : 'text-[#565F6B]'
                      }`}
                    >
                      {game.category}
                      {!game.published ? ' · Brouillon' : ''}
                    </p>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                      selected
                        ? 'bg-[#1D9BF0] border-[#1D9BF0] text-white'
                        : 'border-[#D5DCE3] text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={3} />
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
