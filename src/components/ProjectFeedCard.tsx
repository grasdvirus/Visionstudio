import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { ProjectItem } from '../types';
import { SmartImage } from './SmartImage';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface ProjectFeedCardProps {
  project: ProjectItem;
  creatorAvatar: string;
  brandName: string;
  index: number;
  onSelect: (project: ProjectItem) => void;
}

export function ProjectFeedCard({
  project,
  creatorAvatar,
  brandName,
  index,
  onSelect,
}: ProjectFeedCardProps) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{
        duration: 0.3,
        delay: Math.min(index * 0.04, 0.18),
        ease: EDITORIAL_EASE,
      }}
      onClick={() => onSelect(project)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(project);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Ouvrir le projet ${project.title}`}
      className="ui-card group overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111315]"
    >
      <div className="p-5 pb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-[#E5E9EE] bg-[#F4F6F8] shrink-0">
              <SmartImage
                src={creatorAvatar}
                alt={brandName}
                fallbackTitle={brandName.slice(0, 1)}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-[15px] font-bold text-[#111315] group-hover:underline underline-offset-2 truncate">
                {project.title}
              </h3>
              <p className="text-xs text-[#7C8591] truncate">
                {project.category} · {project.year}
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-[#F4F6F8] text-xs font-medium text-[#565F6B] shrink-0">
            Projet
          </span>
        </div>

        <p className="mt-3.5 text-sm text-[#2A2F35] leading-relaxed">
          {project.summary}
        </p>
      </div>

      {/* Rounded inset media preview matching the Valerie Azer card */}
      <div className="px-5">
        <div className="rounded-2xl overflow-hidden border border-[#E8ECEF] bg-[#F4F6F8] aspect-[16/10]">
          <SmartImage
            src={project.imageUrl}
            alt={project.title}
            fallbackTitle={project.title}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </div>
      </div>

      <div className="px-5 py-4 flex items-center justify-between gap-3">
        <span className="text-xs text-[#7C8591] truncate">
          {project.tools.length > 0 ? project.tools.slice(0, 3).join(' · ') : project.role}
        </span>
        <span className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-xs font-semibold text-[#111315] group-hover:bg-[#111315] group-hover:text-white transition-colors shrink-0">
          <span>Lire</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </motion.article>
  );
}
