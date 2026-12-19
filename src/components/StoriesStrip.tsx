import type { AffiliateLink } from '../types';
import { ToolAvatar } from './AvatarBadges';

interface StoriesStripProps {
  links: AffiliateLink[];
}

export function StoriesStrip({ links }: StoriesStripProps) {
  const top = links.slice(0, 6);
  if (top.length === 0) return null;

  return (
    <div className="ui-card p-3.5">
      <div className="flex items-center justify-between mb-2.5 px-0.5">
        <h2 className="font-display text-[15px] font-bold text-[#111315]">Accès rapide</h2>
        <span className="text-[12px] font-bold text-[#565F6B] tabular-nums">{top.length} liens</span>
      </div>
      <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-0.5">
        {top.map((item) => (
          <a
            key={item.id}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="group flex flex-col items-center gap-1 shrink-0 w-14 text-center"
          >
            <div className="p-0.5 rounded-full ring-2 ring-[#111315]/10 group-hover:ring-[#111315] transition-all">
              <ToolAvatar title={item.title} category={item.category} size="sm" />
            </div>
            <span className="text-[11.5px] font-bold text-[#2A2F35] group-hover:text-[#111315] truncate w-full">
              {item.title.split(' ')[0]}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}
