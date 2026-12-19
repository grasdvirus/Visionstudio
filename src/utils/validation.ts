import type {
  AffiliateCategory,
  AffiliateLink,
  MetricItem,
  ProjectItem,
  SiteProfile,
  SocialLink,
} from '../types';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const HTTPS_URL_REGEX = /^https:\/\/.+$/;
export const MEDIA_URL_REGEX = /^(\/src\/assets\/images\/[a-zA-Z0-9_\-.]+|https:\/\/.+)$/;
export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export const AFFILIATE_CATEGORIES: AffiliateCategory[] = [
  'ia',
  'saas',
  'dev',
  'creation',
  'autre',
];

export const LIMITS = {
  brandName: 80,
  creatorName: 80,
  roleHeadline: 120,
  heroTitle: 140,
  heroLead: 420,
  bioExtended: 1500,
  primaryCtaLabel: 40,
  newsletterTitle: 120,
  newsletterSubtitle: 320,
  affiliationDisclosure: 360,
  location: 80,
  email: 160,
  url: 600,
  metricLabel: 40,
  metricValue: 24,
  metricsCount: 4,
  linkTitle: 80,
  linkDescription: 360,
  promoCode: 40,
  offerLabel: 80,
  providerDomain: 80,
  projectTitle: 100,
  projectCategory: 60,
  projectYear: 12,
  projectSummary: 240,
  projectDescription: 2000,
  projectRole: 80,
  projectTool: 40,
  projectToolsCount: 8,
  socialPlatform: 50,
  socialHandle: 80,
} as const;

export function extractDomain(url: string): string {
  try {
    const parsed = new URL(url.trim());
    return parsed.hostname.replace(/^www\./, '').slice(0, LIMITS.providerDomain) || 'service';
  } catch {
    return 'service';
  }
}

export function sanitizeSlugId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  const stamp = Date.now().toString(36);
  const candidate = `${prefix}-${stamp}-${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '');
  return candidate.slice(0, 64);
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > LIMITS.email) {
    return 'Veuillez saisir une adresse email valide.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Le format de votre adresse email semble incorrect.';
  }
  return null;
}

export function validateHttpsUrl(url: string, label = 'URL'): string | null {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length < 8 || trimmed.length > LIMITS.url) {
    return `${label} doit contenir entre 8 et ${LIMITS.url} caractères.`;
  }
  if (!HTTPS_URL_REGEX.test(trimmed)) {
    return `${label} doit commencer par https://`;
  }
  return null;
}

export function validateOptionalMediaUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.length > LIMITS.url || !MEDIA_URL_REGEX.test(trimmed)) {
    return 'Le visuel doit être une URL https:// valide ou un asset local.';
  }
  return null;
}

export function validateProfileInput(profile: SiteProfile): {
  error: string | null;
  sanitized: Omit<SiteProfile, 'ownerId' | 'updatedAt'>;
} {
  const metrics: MetricItem[] = (profile.metrics || [])
    .map((m) => ({
      label: m.label.trim().slice(0, LIMITS.metricLabel),
      value: m.value.trim().slice(0, LIMITS.metricValue),
    }))
    .filter((m) => m.label.length > 0 && m.value.length > 0)
    .slice(0, LIMITS.metricsCount);

  const sanitized: Omit<SiteProfile, 'ownerId' | 'updatedAt'> = {
    brandName: profile.brandName.trim().slice(0, LIMITS.brandName),
    creatorName: profile.creatorName.trim().slice(0, LIMITS.creatorName),
    roleHeadline: profile.roleHeadline.trim().slice(0, LIMITS.roleHeadline),
    heroTitle: profile.heroTitle.trim().slice(0, LIMITS.heroTitle),
    heroLead: profile.heroLead.trim().slice(0, LIMITS.heroLead),
    bioExtended: profile.bioExtended.trim().slice(0, LIMITS.bioExtended),
    heroImageUrl: profile.heroImageUrl.trim().slice(0, LIMITS.url),
    primaryCtaLabel: profile.primaryCtaLabel.trim().slice(0, LIMITS.primaryCtaLabel),
    newsletterTitle: profile.newsletterTitle.trim().slice(0, LIMITS.newsletterTitle),
    newsletterSubtitle: profile.newsletterSubtitle.trim().slice(0, LIMITS.newsletterSubtitle),
    affiliationDisclosure: profile.affiliationDisclosure.trim().slice(0, LIMITS.affiliationDisclosure),
    location: profile.location.trim().slice(0, LIMITS.location),
    contactEmail: profile.contactEmail.trim().slice(0, LIMITS.email),
    metrics,
  };

  if (!sanitized.brandName) return { error: 'Le nom de marque est requis.', sanitized };
  if (!sanitized.creatorName) return { error: 'Le nom du créateur est requis.', sanitized };
  if (!sanitized.roleHeadline) return { error: 'La ligne de rôle est requise.', sanitized };
  if (!sanitized.heroTitle) return { error: 'Le titre principal est requis.', sanitized };
  if (!sanitized.heroLead) return { error: 'Le texte d’accroche est requis.', sanitized };
  if (!sanitized.bioExtended) return { error: 'La biographie détaillée est requise.', sanitized };
  if (!sanitized.primaryCtaLabel) return { error: 'Le libellé du bouton principal est requis.', sanitized };
  if (!sanitized.newsletterTitle) return { error: 'Le titre newsletter est requis.', sanitized };
  if (!sanitized.newsletterSubtitle) return { error: 'La description newsletter est requise.', sanitized };
  if (!sanitized.affiliationDisclosure) return { error: 'La mention de transparence est requise.', sanitized };

  const mediaErr = validateOptionalMediaUrl(sanitized.heroImageUrl);
  if (mediaErr) return { error: mediaErr, sanitized };

  if (sanitized.contactEmail && !EMAIL_REGEX.test(sanitized.contactEmail)) {
    return { error: 'L’email de contact public est invalide.', sanitized };
  }

  return { error: null, sanitized };
}

export function validateAffiliateLinkInput(
  input: Omit<AffiliateLink, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'providerDomain'>,
): {
  error: string | null;
  sanitized: Omit<AffiliateLink, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
} {
  const url = input.url.trim().slice(0, LIMITS.url);
  const mediaUrl = (input.mediaUrl || '').trim().slice(0, LIMITS.url);
  const sanitized = {
    title: input.title.trim().slice(0, LIMITS.linkTitle),
    category: AFFILIATE_CATEGORIES.includes(input.category) ? input.category : 'autre',
    description: input.description.trim().slice(0, LIMITS.linkDescription),
    url,
    promoCode: input.promoCode.trim().slice(0, LIMITS.promoCode),
    offerLabel: input.offerLabel.trim().slice(0, LIMITS.offerLabel),
    providerDomain: extractDomain(url),
    mediaUrl,
    featured: Boolean(input.featured),
    published: Boolean(input.published),
    order: Math.max(0, Math.min(9999, Number.isFinite(Number(input.order)) ? Math.round(Number(input.order)) : 0)),
  };

  if (!sanitized.title) return { error: 'Le nom du service est requis.', sanitized };
  if (!sanitized.description) return { error: 'Une courte description est requise.', sanitized };
  const urlErr = validateHttpsUrl(sanitized.url, 'Le lien affilié');
  if (urlErr) return { error: urlErr, sanitized };
  const mediaErr = validateOptionalMediaUrl(sanitized.mediaUrl);
  if (mediaErr) return { error: mediaErr, sanitized };

  return { error: null, sanitized };
}

export function validateProjectInput(
  input: Omit<ProjectItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): {
  error: string | null;
  sanitized: Omit<ProjectItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
} {
  const tools = (input.tools || [])
    .map((t) => t.trim().slice(0, LIMITS.projectTool))
    .filter((t) => t.length > 0)
    .slice(0, LIMITS.projectToolsCount);

  const sanitized = {
    title: input.title.trim().slice(0, LIMITS.projectTitle),
    category: input.category.trim().slice(0, LIMITS.projectCategory),
    year: input.year.trim().slice(0, LIMITS.projectYear),
    summary: input.summary.trim().slice(0, LIMITS.projectSummary),
    description: input.description.trim().slice(0, LIMITS.projectDescription),
    role: input.role.trim().slice(0, LIMITS.projectRole),
    tools,
    externalUrl: input.externalUrl.trim().slice(0, LIMITS.url),
    imageUrl: input.imageUrl.trim().slice(0, LIMITS.url),
    layout: input.layout === 'large' ? ('large' as const) : ('compact' as const),
    published: Boolean(input.published),
    order: Math.max(0, Math.min(9999, Number.isFinite(Number(input.order)) ? Math.round(Number(input.order)) : 0)),
  };

  if (!sanitized.title) return { error: 'Le titre du projet est requis.', sanitized };
  if (!sanitized.category) return { error: 'La catégorie est requise.', sanitized };
  if (sanitized.year.length < 4) return { error: 'L’année doit comporter au moins 4 caractères.', sanitized };
  if (!sanitized.summary) return { error: 'Le résumé est requis.', sanitized };
  if (!sanitized.description) return { error: 'La description complète est requise.', sanitized };
  if (sanitized.externalUrl) {
    const extErr = validateHttpsUrl(sanitized.externalUrl, 'Le lien externe');
    if (extErr) return { error: extErr, sanitized };
  }
  const mediaErr = validateOptionalMediaUrl(sanitized.imageUrl);
  if (mediaErr) return { error: mediaErr, sanitized };

  return { error: null, sanitized };
}

export function validateSocialInput(
  input: Omit<SocialLink, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): {
  error: string | null;
  sanitized: Omit<SocialLink, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
} {
  const avatarUrl = (input.avatarUrl || '').trim().slice(0, LIMITS.url);
  const sanitized = {
    platform: input.platform.trim().slice(0, LIMITS.socialPlatform),
    handle: input.handle.trim().slice(0, LIMITS.socialHandle),
    url: input.url.trim().slice(0, LIMITS.url),
    avatarUrl,
    published: Boolean(input.published),
    order: Math.max(0, Math.min(9999, Number.isFinite(Number(input.order)) ? Math.round(Number(input.order)) : 0)),
  };

  if (!sanitized.platform) return { error: 'Le nom du réseau est requis.', sanitized };
  if (!sanitized.handle) return { error: 'L’identifiant affiché est requis.', sanitized };
  const urlErr = validateHttpsUrl(sanitized.url, 'L’URL du profil');
  if (urlErr) return { error: urlErr, sanitized };
  const mediaErr = validateOptionalMediaUrl(sanitized.avatarUrl);
  if (mediaErr) return { error: mediaErr, sanitized };

  return { error: null, sanitized };
}
