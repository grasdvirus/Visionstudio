export type AffiliateCategory = 'ia' | 'saas' | 'dev' | 'creation' | 'autre';

export interface MetricItem {
  label: string;
  value: string;
}

export interface SiteProfile {
  brandName: string;
  creatorName: string;
  roleHeadline: string;
  heroTitle: string;
  heroLead: string;
  bioExtended: string;
  heroImageUrl: string;
  primaryCtaLabel: string;
  newsletterTitle: string;
  newsletterSubtitle: string;
  affiliationDisclosure: string;
  location: string;
  contactEmail: string;
  metrics: MetricItem[];
  ownerId?: string;
  updatedAt?: unknown;
}

export interface AffiliateLink {
  id: string;
  title: string;
  category: AffiliateCategory;
  description: string;
  url: string;
  promoCode: string;
  offerLabel: string;
  providerDomain: string;
  mediaUrl?: string;
  featured: boolean;
  published: boolean;
  order: number;
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  year: string;
  summary: string;
  description: string;
  role: string;
  tools: string[];
  externalUrl: string;
  imageUrl: string;
  layout: 'large' | 'compact';
  published: boolean;
  order: number;
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SocialLink {
  id: string;
  platform: string;
  handle: string;
  url: string;
  avatarUrl?: string;
  published: boolean;
  order: number;
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  source: 'portfolio_footer' | 'portfolio_hero';
  createdAt?: { seconds: number; nanoseconds: number } | Date | null;
}

export interface ChatMessage {
  id: string;
  authorUid: string;
  authorName: string;
  authorHandle: string;
  authorPhotoUrl: string;
  isVerifiedAuthor?: boolean;
  isPinned?: boolean;
  pinnedAtMs?: number;
  communityId?: string;
  text: string;
  likesCount: number;
  replyToId?: string;
  replyToAuthorName?: string;
  replyToAuthorHandle?: string;
  replyToText?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedMessage {
  id: string;
  userId: string;
  messageId: string;
  authorName: string;
  authorHandle: string;
  authorPhotoUrl: string;
  isVerifiedAuthor?: boolean;
  text: string;
  messageCreatedAtMs: number;
  savedAt?: unknown;
}

export interface PublicProfile {
  userId: string;
  displayName: string;
  handle: string;
  photoUrl: string;
  headline: string;
  domain: string;
  skills: string[];
  bio: string;
  location: string;
  websiteUrl: string;
  followersCount: number;
  followingCount: number;
  isVerified: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type HomeSectionKey = 'communities' | 'ads' | 'tools' | 'games';

export interface HomeConfig {
  title: string;
  subtitle: string;
  showCommunities: boolean;
  showAds: boolean;
  showTools: boolean;
  showGames: boolean;
  featuredLinkIds: string[];
  featuredGameIds: string[];
  sectionOrder: HomeSectionKey[];
  ownerId?: string;
  updatedAt?: unknown;
}

export interface AdBanner {
  id: string;
  title: string;
  sponsorName: string;
  badgeLabel: string;
  description: string;
  mediaType: 'images' | 'video';
  imageUrls: string[];
  videoUrl: string;
  posterUrl: string;
  autoScrollSeconds: number;
  ctaLabel: string;
  ctaUrl: string;
  promoCode: string;
  accentColor: string;
  aspectRatio: '16/9' | '4/3' | '21/9';
  showOnHome: boolean;
  published: boolean;
  order: number;
  ownerId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatCommunity {
  id: string;
  name: string;
  slug: string;
  description: string;
  avatarUrl: string;
  colorHex: string;
  membersCount: number;
  creatorUid: string;
  creatorName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const CATEGORY_LABELS: Record<AffiliateCategory, string> = {
  ia: 'Intelligence artificielle',
  saas: 'SaaS & Productivité',
  dev: 'Développement & Cloud',
  creation: 'Design & Création',
  autre: 'Autres services',
};

export const CATEGORY_SHORT_LABELS: Record<AffiliateCategory, string> = {
  ia: 'IA',
  saas: 'SaaS',
  dev: 'Dev',
  creation: 'Création',
  autre: 'Autre',
};

export const ADMIN_EMAIL = 'visiostud8@gmail.com';
