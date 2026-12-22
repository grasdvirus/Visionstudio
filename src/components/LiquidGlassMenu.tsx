import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import {
  Bookmark,
  FolderKanban,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Share2,
  Sparkles,
  User as UserIcon,
  UserCog,
  X,
} from 'lucide-react';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface LiquidGlassMenuProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onGoHome: () => void;
  onGoTools: () => void;
  onGoProjects: () => void;
  onGoChat: () => void;
  onGoSavedChat: () => void;
  onGoAbout: () => void;
  onGoMyProfile: () => void;
  onGoNewsletter: () => void;
  onShare: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

interface GlassActionItem {
  key: string;
  label: string;
  subtitle: string;
  icon: typeof Sparkles;
  accent: string;
  onClick: () => void;
}

export function LiquidGlassMenu({
  open,
  user,
  onClose,
  onGoHome,
  onGoTools,
  onGoProjects,
  onGoChat,
  onGoSavedChat,
  onGoAbout,
  onGoMyProfile,
  onGoNewsletter,
  onShare,
  onSignIn,
  onSignOut,
}: LiquidGlassMenuProps) {
  const [touchGlowKey, setTouchGlowKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const actions: GlassActionItem[] = [
    {
      key: 'home',
      label: 'Accueil',
      subtitle: 'Sélection, actus & communautés',
      icon: Sparkles,
      accent: 'from-sky-400/35 to-indigo-400/25',
      onClick: () => {
        onClose();
        onGoHome();
      },
    },
    {
      key: 'chat',
      label: 'Chat direct',
      subtitle: 'Général & communautés',
      icon: MessageCircle,
      accent: 'from-sky-400/35 to-blue-500/20',
      onClick: () => {
        onClose();
        onGoChat();
      },
    },
    {
      key: 'tools',
      label: 'Outils affiliés',
      subtitle: 'IA, SaaS & services',
      icon: Sparkles,
      accent: 'from-indigo-400/35 to-sky-400/20',
      onClick: () => {
        onClose();
        onGoTools();
      },
    },
    {
      key: 'projects',
      label: 'Game',
      subtitle: 'Jeux web & démos',
      icon: FolderKanban,
      accent: 'from-violet-400/30 to-sky-400/20',
      onClick: () => {
        onClose();
        onGoProjects();
      },
    },
    {
      key: 'saved',
      label: 'Enregistrés',
      subtitle: 'Posts mis de côté',
      icon: Bookmark,
      accent: 'from-amber-400/30 to-rose-300/20',
      onClick: () => {
        onClose();
        onGoSavedChat();
      },
    },
    {
      key: 'newsletter',
      label: 'Newsletter',
      subtitle: 'S’inscrire aux nouveautés',
      icon: Mail,
      accent: 'from-emerald-400/30 to-cyan-300/20',
      onClick: () => {
        onClose();
        onGoNewsletter();
      },
    },
    {
      key: 'my-profile',
      label: 'Mon profil',
      subtitle: user ? 'Bio, domaine & compétences' : 'Se connecter pour créer',
      icon: UserCog,
      accent: 'from-sky-400/35 to-cyan-300/25',
      onClick: () => {
        onClose();
        onGoMyProfile();
      },
    },
    {
      key: 'about',
      label: 'À propos',
      subtitle: 'Bio & transparence',
      icon: UserIcon,
      accent: 'from-slate-300/40 to-white/30',
      onClick: () => {
        onClose();
        onGoAbout();
      },
    },
    {
      key: 'share',
      label: 'Partager',
      subtitle: 'Copier le lien du site',
      icon: Share2,
      accent: 'from-cyan-400/30 to-blue-400/20',
      onClick: () => {
        onClose();
        onShare();
      },
    },
    user
      ? {
          key: 'auth',
          label: 'Déconnexion',
          subtitle: user.displayName || 'Compte Google',
          icon: LogOut,
          accent: 'from-rose-400/30 to-orange-300/20',
          onClick: () => {
            onClose();
            void onSignOut();
          },
        }
      : {
          key: 'auth',
          label: 'Connexion Google',
          subtitle: 'Participer au chat direct',
          icon: LogIn,
          accent: 'from-blue-400/35 to-cyan-300/25',
          onClick: () => {
            onClose();
            void onSignIn();
          },
        },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="liquid-glass-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Actions rapides"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#DCE6F2]/45 backdrop-blur-2xl"
        >
          {/* Ambient luminous backdrop orbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-16 w-72 h-72 rounded-full bg-sky-300/35 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -right-12 w-80 h-80 rounded-full bg-indigo-300/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-white/40 blur-3xl"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[460px] max-h-[90vh] overflow-y-auto rounded-[28px] p-5 bg-white/45 backdrop-blur-2xl border-[1.5px] border-white/85 shadow-[0_24px_60px_rgba(17,19,21,0.12),inset_0_1.5px_3px_rgba(255,255,255,0.95)]"
          >
            <div className="flex items-center justify-between gap-3 mb-4 px-1">
              <div>
                <h2 className="font-display text-lg font-bold text-[#111315] leading-tight">
                  Actions rapides
                </h2>
                <p className="text-xs font-bold text-[#4A5565] mt-0.5">
                  Navigation & raccourcis en direct
                </p>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={onClose}
                aria-label="Fermer le menu"
                className="liquid-glass-orb w-10 h-10 rounded-full flex items-center justify-center text-[#111315] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" strokeWidth={2.4} />
              </motion.button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {actions.map((item, idx) => {
                const Icon = item.icon;
                const glowing = touchGlowKey === item.key;
                return (
                  <motion.button
                    key={item.key}
                    type="button"
                    initial={{ opacity: 0, y: 12, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: 0.26,
                      delay: idx * 0.03,
                      ease: EDITORIAL_EASE,
                    }}
                    whileTap={{ scale: 0.93 }}
                    onPointerDown={() => setTouchGlowKey(item.key)}
                    onPointerUp={() => window.setTimeout(() => setTouchGlowKey(null), 260)}
                    onPointerLeave={() => setTouchGlowKey(null)}
                    onClick={item.onClick}
                    className="liquid-glass-btn rounded-2xl p-3.5 text-left flex flex-col gap-2 cursor-pointer"
                  >
                    {glowing && (
                      <motion.span
                        layoutId="glassTouchRipple"
                        initial={{ opacity: 0.9, scale: 0.6 }}
                        animate={{ opacity: 0, scale: 1.65 }}
                        transition={{ duration: 0.45 }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white via-sky-200/70 to-transparent pointer-events-none"
                      />
                    )}
                    <span
                      className={`relative z-10 w-10 h-10 rounded-full bg-gradient-to-br ${item.accent} border border-white/85 shadow-[inset_0_1px_2px_rgba(255,255,255,0.95)] flex items-center justify-center text-[#111315]`}
                    >
                      <Icon className="w-[18px] h-[18px]" strokeWidth={2.3} />
                    </span>
                    <div className="relative z-10 min-w-0">
                      <p className="text-[14px] font-bold text-[#111315] leading-tight truncate">
                        {item.label}
                      </p>
                      <p className="text-[11.5px] font-bold text-[#4A5565] mt-0.5 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
