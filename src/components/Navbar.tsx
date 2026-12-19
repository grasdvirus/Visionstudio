import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Check, Monitor, Moon, MoreHorizontal, Share2, Sun, X } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import { EDITORIAL_EASE } from './MotionPrimitives';
import { PvlTriggerButton } from './PvlTriggerButton';

interface NavbarProps {
  brandName: string;
  creatorHandle: string;
  isAuthenticatedAdmin: boolean;
  themeMode: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  onShareClick: () => void;
  onAdminClick: () => void;
  onHomeClick: () => void;
}

const THEME_OPTIONS: Array<{ key: ThemeMode; label: string; icon: typeof Sun }> = [
  { key: 'light', label: 'Clair', icon: Sun },
  { key: 'dark', label: 'Sombre', icon: Moon },
  { key: 'system', label: 'Système', icon: Monitor },
];

export function Navbar({
  brandName,
  creatorHandle,
  isAuthenticatedAdmin,
  themeMode,
  onThemeChange,
  onShareClick,
  onAdminClick,
  onHomeClick,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapperRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 190,
    damping: 32,
    restDelta: 0.001,
  });

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuWrapperRef.current && !menuWrapperRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 px-2.5 sm:px-3.5 lg:px-4 pt-2.5 pb-1.5 pointer-events-none">
      <div className="w-full max-w-[1800px] mx-auto flex items-center justify-between gap-3 pointer-events-auto">
        {/* Left: Circular brand/home button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={onHomeClick}
          className="h-10.5 px-4.5 rounded-full bg-white/95 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.04)] inline-flex items-center gap-2 text-[13.5px] sm:text-sm font-display font-bold tracking-tight text-[#111315] hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {brandName}
        </motion.button>

        {/* Center: Floating handle pill */}
        <div className="hidden sm:flex items-center gap-2 h-10.5 px-4.5 rounded-full bg-white/92 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.04)] relative overflow-hidden">
          <span className="text-[13.5px] sm:text-sm font-bold text-[#111315] whitespace-nowrap">
            @{creatorHandle}
          </span>
          <motion.div
            aria-hidden="true"
            style={{ scaleX }}
            className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#111315] origin-left"
          />
        </div>

        {/* Right: Circular Share & More actions */}
        <div ref={menuWrapperRef} className="flex items-center gap-2 shrink-0 relative">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onShareClick}
            aria-label="Partager la page"
            title="Copier le lien du portfolio"
            className="w-10.5 h-10.5 rounded-full bg-white/95 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.04)] flex items-center justify-center text-[#111315] hover:bg-[#F4F6F8] transition-colors cursor-pointer"
          >
            <Share2 className="w-[18px] h-[18px]" strokeWidth={2.2} />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={menuOpen}
            className="w-10.5 h-10.5 rounded-full bg-white/95 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.04)] flex items-center justify-center text-[#111315] hover:bg-[#F4F6F8] transition-colors cursor-pointer"
          >
            {menuOpen ? (
              <X className="w-[18px] h-[18px]" strokeWidth={2.2} />
            ) : (
              <MoreHorizontal className="w-[18px] h-[18px]" strokeWidth={2.2} />
            )}
          </motion.button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                className="absolute right-0 top-12.5 w-56 bg-white border border-[#E5E9EE] rounded-2xl shadow-xl p-1.5 z-50 space-y-1"
              >
                <div className="px-2.5 pt-1.5 pb-1">
                  <p className="text-[11px] font-bold text-[#7C8591] uppercase tracking-wider mb-1.5">
                    Apparence
                  </p>
                  <div className="space-y-0.5" role="radiogroup" aria-label="Thème d’affichage">
                    {THEME_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = themeMode === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => onThemeChange(opt.key)}
                          className={`w-full px-2.5 py-2 rounded-xl text-left text-[12.5px] font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#111315] text-white'
                              : 'text-[#111315] hover:bg-[#F4F6F8]'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <Icon className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                            <span>{opt.label}</span>
                          </span>
                          {active && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.6} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-[#EAEEF2] my-1" />

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onShareClick();
                  }}
                  className="w-full px-3 py-2.5 rounded-xl text-left text-[13px] font-bold text-[#111315] hover:bg-[#F4F6F8] flex items-center gap-2 cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-[#565F6B]" strokeWidth={2.2} />
                  <span>Copier le lien</span>
                </button>
                <PvlTriggerButton
                  isAuthenticatedAdmin={isAuthenticatedAdmin}
                  onBeforeUnlock={() => setMenuOpen(false)}
                  onUnlock={onAdminClick}
                  label="PVL"
                  className="w-full px-3 py-2.5 rounded-xl text-left text-[13px] font-bold text-[#111315] hover:bg-[#F4F6F8] flex items-center cursor-pointer"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
