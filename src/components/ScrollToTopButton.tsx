import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { EDITORIAL_EASE } from './MotionPrimitives';

export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 340);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          key="scroll-to-top"
          type="button"
          initial={{ opacity: 0, scale: 0.8, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 12 }}
          transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
          whileTap={{ scale: 0.9 }}
          onClick={handleScrollTop}
          aria-label="Remonter vers le haut"
          title="Remonter vers le haut"
          className="fixed bottom-5 right-4 sm:right-6 z-40 w-11.5 h-11.5 rounded-full bg-[#111315] text-white shadow-[0_10px_28px_rgba(17,19,21,0.28)] border border-white/20 flex items-center justify-center hover:bg-[#272A2E] transition-colors cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" strokeWidth={2.5} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
