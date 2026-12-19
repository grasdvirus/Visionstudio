import { useMemo } from 'react';
import {
  Bot,
  Code2,
  Compass,
  Github,
  Globe,
  Instagram,
  Layers,
  Linkedin,
  Mail,
  Palette,
  Share2,
  Sparkles,
  Twitter,
  Youtube,
} from 'lucide-react';
import type { AffiliateCategory } from '../types';
import { SmartImage } from './SmartImage';

const AVATAR_TONES = [
  'bg-[#111315] text-white',
  'bg-[#E6ECF2] text-[#111315]',
  'bg-[#DCE6EE] text-[#111315]',
  'bg-[#23272C] text-white',
  'bg-[#EDF1F5] text-[#111315]',
  'bg-[#D9E2EC] text-[#111315]',
];

function hashIndex(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return Math.abs(h);
}

interface ToolAvatarProps {
  title: string;
  category: AffiliateCategory;
  size?: 'sm' | 'md' | 'lg';
}

export function ToolAvatar({ title, category, size = 'md' }: ToolAvatarProps) {
  const tone = useMemo(() => AVATAR_TONES[hashIndex(title)], [title]);
  const sizeClass =
    size === 'sm'
      ? 'w-8.5 h-8.5 text-[11px]'
      : size === 'lg'
        ? 'w-10.5 h-10.5 text-sm'
        : 'w-9.5 h-9.5 text-xs';

  const Icon =
    category === 'ia'
      ? Sparkles
      : category === 'saas'
        ? Layers
        : category === 'dev'
          ? Code2
          : category === 'creation'
            ? Palette
            : Bot;

  return (
    <div
      className={`${sizeClass} ${tone} rounded-full flex items-center justify-center shrink-0 ring-1 ring-black/5`}
      aria-hidden="true"
    >
      <Icon className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'} strokeWidth={2.2} />
    </div>
  );
}

interface SocialAvatarProps {
  platform: string;
  avatarUrl?: string;
  size?: 'sm' | 'md';
}

export function SocialAvatar({ platform, avatarUrl, size = 'md' }: SocialAvatarProps) {
  const lower = platform.toLowerCase();
  const sizeClass = size === 'sm' ? 'w-8.5 h-8.5' : 'w-9.5 h-9.5';

  if (avatarUrl) {
    return (
      <div
        className={`${sizeClass} rounded-full overflow-hidden border border-[#E5E9EE] bg-[#F4F6F8] shrink-0`}
      >
        <SmartImage
          src={avatarUrl}
          alt={platform}
          fallbackTitle={platform.slice(0, 1)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const Icon = lower.includes('youtube')
    ? Youtube
    : lower.includes('linkedin')
      ? Linkedin
      : lower.includes('x') || lower.includes('twitter')
        ? Twitter
        : lower.includes('github')
          ? Github
          : lower.includes('insta')
            ? Instagram
            : lower.includes('mail') || lower.includes('news')
              ? Mail
              : lower.includes('web')
                ? Compass
                : lower.includes('share')
                  ? Share2
                  : Globe;

  return (
    <div
      className={`${sizeClass} rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-[#111315] flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <Icon className="w-4 h-4" strokeWidth={2.1} />
    </div>
  );
}
