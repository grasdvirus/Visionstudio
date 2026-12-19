import { useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Lock, MoreHorizontal, Share2, X } from 'lucide-react';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface NavbarProps {
  brandName: string;
  creatorHandle: string;
  onShareClick: () => void;
  onAdminClick: () => void;
  onHomeClick: () => void;
}

export function Navbar({
  brandName,
  creatorHandle,
  onShareClick,
  onAdminClick,
  onHomeClick,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 190,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 pb-2 pointer-events-none">
      <div className="max-w-[1260px] mx-auto flex items-center justify-between gap-4 pointer-events-auto">
        {/* Left: Circular brand/home button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={onHomeClick}
          className="h-11 px-4 rounded-full bg-white/92 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.04)] inline-flex items-center gap-2 text-sm font-display font-bold tracking-tight text-[#111315] hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {brandName}
        </motion.button>

        {/* Center: Floating handle pill (inspired directly by the screenshot's centered handle header) */}
        <div className="hidden sm:flex items-center gap-2 h-11 px-5 rounded-full bg-white/90 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.04)] relative overflow-hidden">
          <span className="text-sm font-semibold text-[#111315] whitespace-nowrap">
            @{creatorHandle}
          </span>
          <motion.div
            aria-hidden="true"
            style={{ scaleX }}
            className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#111315] origin-left"
          />
        </div>

        {/* Right: Circular Share & More actions */}
        <div className="flex items-center gap-2 shrink-0 relative">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onShareClick}
            aria-label="Partager la page"
            title="Copier le lien du portfolio"
            className="w-11 h-11 rounded-full bg-white/92 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.04)] flex items-center justify-center text-[#111315] hover:bg-[#F4F6F8] transition-colors cursor-pointer"
          >
            <Share2 className="w-[18px] h-[18px]" strokeWidth={1.8} />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={menuOpen}
            className="w-11 h-11 rounded-full bg-white/92 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.04)] flex items-center justify-center text-[#111315] hover:bg-[#F4F6F8] transition-colors cursor-pointer"
          >
            {menuOpen ? (
              <X className="w-[18px] h-[18px]" strokeWidth={1.8} />
            ) : (
              <MoreHorizontal className="w-[18px] h-[18px]" strokeWidth={1.8} />
            )}
          </motion.button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                className="absolute right-0 top-13 w-52 bg-white border border-[#E5E9EE] rounded-2xl shadow-xl p-1.5 z-50"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onShareClick();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-medium text-[#111315] hover:bg-[#F4F6F8] flex items-center gap-2.5 cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-[#7C8591]" />
                  <span>Copier le lien</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onAdminClick();
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl text-left text-sm font-medium text-[#111315] hover:bg-[#F4F6F8] flex items-center gap-2.5 cursor-pointer"
                >
                  <Lock className="w-4 h-4 text-[#7C8591]" />
                  <span>Espace admin</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
