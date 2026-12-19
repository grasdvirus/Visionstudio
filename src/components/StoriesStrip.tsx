import type { AffiliateLink } from '../types';
import { ToolAvatar } from './AvatarBadges';

interface StoriesStripProps {
  links: AffiliateLink[];
}

export function StoriesStrip({ links }: StoriesStripProps) {
  const top = links.slice(0, 6);
  if (top.length === 0) return null;

  return (
    <div className="ui-card p-4">
      <div className="flex items-center justify-between mb-3 px-0.5">
        <h2 className="font-display text-sm font-bold text-[#111315]">Accès rapide</h2>
        <span className="text-[11px] text-[#7C8591] tabular-nums">{top.length} liens</span>
      </div>
      <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
        {top.map((item) => (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="group flex flex-col items-center gap-1.5 shrink-0 w-14 text-center"
          >
            <div className="p-0.5 rounded-full ring-2 ring-[#111315]/10 group-hover:ring-[#111315] transition-all">
              <ToolAvatar title={item.title} category={item.category} size="md" />
            </div>
            <span className="text-[11px] font-medium text-[#565F6B] group-hover:text-[#111315] truncate w-full">
              {item.title.split(' ')[0]}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
