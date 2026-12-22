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
      aria-label={`Ouvrir le jeu ${project.title}`}
      className="ui-card group overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111315]"
    >
      <div className="p-4 pb-3">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-[#E5E9EE] bg-[#F4F6F8] shrink-0">
              <SmartImage
                src={creatorAvatar}
                alt={brandName}
                fallbackTitle={brandName.slice(0, 1)}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-[15.5px] font-bold text-[#111315] group-hover:underline underline-offset-2 truncate">
                {project.title}
              </h3>
              <p className="text-[12.5px] font-bold text-[#565F6B] truncate">
                {project.category} · {project.year}
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-[#F4F6F8] text-[12px] font-bold text-[#2A2F35] shrink-0">
            Game
          </span>
        </div>

        <p className="mt-3 text-[14px] font-bold text-[#2A2F35] leading-[1.45]">
          {project.summary}
        </p>
      </div>

      {/* Rounded inset media preview */}
      <div className="px-4">
        <div className="rounded-2xl overflow-hidden border border-[#E5E9EE] bg-[#F4F6F8] aspect-[16/10]">
          <SmartImage
            src={project.imageUrl}
            alt={project.title}
            fallbackTitle={project.title}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </div>
      </div>

      <div className="px-4 py-3 flex items-center justify-between gap-2.5">
        <span className="text-[12px] font-bold text-[#565F6B] truncate">
          {project.tools.length > 0 ? project.tools.slice(0, 3).join(' · ') : project.role}
        </span>
        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-[12.5px] font-bold text-[#111315] group-hover:bg-[#111315] group-hover:text-white transition-colors shrink-0">
          <span>Jouer au jeu</span>
          <ArrowUpRight className="w-4 h-4" strokeWidth={2.4} />
        </span>
      </div>
    </motion.article>
  );
}
