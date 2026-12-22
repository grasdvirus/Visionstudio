import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import type { ProjectItem } from '../types';
import { SmartImage } from './SmartImage';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface ProjectLightboxProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function ProjectLightbox({ project, onClose }: ProjectLightboxProps) {
  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key="lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
          className="fixed inset-0 z-50 bg-[#111315]/55 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-project-title"
          onClick={onClose}
        >
          <motion.div
            key={project.id}
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            className="w-full max-w-3xl bg-white border border-[#E5E9EE] rounded-[28px] my-auto overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#F0F2F5]">
              <div className="flex items-center gap-2 text-xs text-[#7C8591]">
                <span className="font-semibold text-[#111315]">{project.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{project.year}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer la fiche du jeu"
                className="w-8 h-8 rounded-full bg-[#F4F6F8] hover:bg-[#E5E9EE] flex items-center justify-center text-[#111315] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6">
              <div className="rounded-2xl overflow-hidden border border-[#E8ECEF] bg-[#F4F6F8] aspect-[16/9]">
                <SmartImage
                  src={project.imageUrl}
                  alt={project.title}
                  fallbackTitle={project.title}
                  interactiveVideo
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="mt-5">
                <h2
                  id="lightbox-project-title"
                  className="font-display text-2xl font-bold tracking-tight text-[#111315]"
                >
                  {project.title}
                </h2>
                {project.role && (
                  <p className="mt-1 text-xs font-medium text-[#7C8591]">{project.role}</p>
                )}
                <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-[#363C44] whitespace-pre-line">
                  {project.description}
                </p>

                {project.tools.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {project.tools.map((tool) => (
                      <span
                        key={tool}
                        className="px-3 py-1 rounded-full bg-[#F4F6F8] border border-[#E8ECEF] text-xs font-medium text-[#111315]"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-6 pt-4 border-t border-[#F0F2F5] flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-full bg-[#F4F6F8] text-xs font-semibold text-[#111315] hover:bg-[#E5E9EE] transition-colors cursor-pointer"
                  >
                    Fermer
                  </button>
                  {project.externalUrl && project.externalUrl.startsWith('https://') && (
                    <a
                      href={project.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#111315] text-white text-xs font-semibold hover:bg-[#272A2E] transition-colors"
                    >
                      <span>Commencer la partie</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
