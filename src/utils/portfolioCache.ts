import type { AffiliateLink, ProjectItem, SiteProfile, SocialLink } from '../types';

export interface CachedPortfolioSnapshot {
  profile: SiteProfile;
  affiliateLinks: AffiliateLink[];
  projects: ProjectItem[];
  socialLinks: SocialLink[];
  savedAt: number;
}

const CACHE_KEY = 'portfolio_live_snapshot_v1';

export function readPortfolioCache(): CachedPortfolioSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedPortfolioSnapshot>;
    if (
      !parsed ||
      !parsed.profile ||
      typeof parsed.profile.brandName !== 'string' ||
      !Array.isArray(parsed.affiliateLinks) ||
      !Array.isArray(parsed.projects) ||
      !Array.isArray(parsed.socialLinks)
    ) {
      return null;
    }
    return {
      profile: parsed.profile,
      affiliateLinks: parsed.affiliateLinks,
      projects: parsed.projects,
      socialLinks: parsed.socialLinks,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function writePortfolioCache(snapshot: Omit<CachedPortfolioSnapshot, 'savedAt'>): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: CachedPortfolioSnapshot = {
      ...snapshot,
      savedAt: Date.now(),
    };
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}
