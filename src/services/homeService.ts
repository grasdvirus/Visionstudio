import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { AdBanner, HomeConfig, HomeSectionKey } from '../types';
import { sanitizeSlugId } from '../utils/validation';
import { normalizeMediaUrl } from './storageService';

export const DEFAULT_HOME_CONFIG: HomeConfig = {
  title: 'Accueil',
  subtitle: 'Communautés, sélection à la une, outils recommandés et jeux web.',
  showCommunities: true,
  showAds: true,
  showTools: true,
  showGames: true,
  featuredLinkIds: [],
  featuredGameIds: [],
  sectionOrder: ['communities', 'ads', 'tools', 'games'],
};

export const AD_ACCENT_PRESETS = [
  '#111315',
  '#1D9BF0',
  '#10B981',
  '#7C3AED',
  '#F59E0B',
  '#E11D48',
] as const;

export const AD_BADGE_PRESETS = [
  'Sponsorisé',
  'Promo',
  'Nouveau',
  'Partenaire',
  'Annonce',
  'Sélection',
] as const;

function sanitizeSectionOrder(order: unknown): HomeSectionKey[] {
  const valid: HomeSectionKey[] = ['communities', 'ads', 'tools', 'games'];
  const picked: HomeSectionKey[] = [];
  if (Array.isArray(order)) {
    for (const item of order) {
      if (valid.includes(item as HomeSectionKey) && !picked.includes(item as HomeSectionKey)) {
        picked.push(item as HomeSectionKey);
      }
    }
  }
  for (const key of valid) {
    if (!picked.includes(key)) picked.push(key);
  }
  return picked;
}

function sanitizeMediaUrl(raw: string): string {
  const trimmed = normalizeMediaUrl(raw);
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    /^\/src\/assets\/images\/[a-zA-Z0-9_\-.]+$/.test(trimmed)
  ) {
    return trimmed;
  }
  return '';
}

function sanitizeOptionalHttps(raw: string): string {
  const trimmed = raw.trim().slice(0, 600);
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') && trimmed.length >= 8) return trimmed;
  return '';
}

function sanitizeHex(raw: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(raw.trim()) ? raw.trim() : '#111315';
}

export async function fetchPublicHomeData(): Promise<{
  homeConfig: HomeConfig;
  adBanners: AdBanner[];
}> {
  const [cfgRes, adsRes] = await Promise.allSettled([
    getDoc(doc(db, 'homeConfig', 'main')),
    getDocs(query(collection(db, 'adBanners'), where('published', '==', true), limit(40))),
  ]);

  let homeConfig = DEFAULT_HOME_CONFIG;
  if (cfgRes.status === 'fulfilled' && cfgRes.value.exists()) {
    const data = cfgRes.value.data() as Partial<HomeConfig>;
    homeConfig = {
      ...DEFAULT_HOME_CONFIG,
      ...data,
      featuredLinkIds: Array.isArray(data.featuredLinkIds) ? data.featuredLinkIds.slice(0, 20) : [],
      featuredGameIds: Array.isArray(data.featuredGameIds) ? data.featuredGameIds.slice(0, 20) : [],
      sectionOrder: sanitizeSectionOrder(data.sectionOrder),
    };
  }

  let adBanners: AdBanner[] = [];
  if (adsRes.status === 'fulfilled') {
    adBanners = adsRes.value.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AdBanner, 'id'>) }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  return { homeConfig, adBanners };
}

export async function fetchAdminHomeData(): Promise<{
  homeConfig: HomeConfig;
  adBanners: AdBanner[];
}> {
  let homeConfig = DEFAULT_HOME_CONFIG;
  try {
    const snap = await getDoc(doc(db, 'homeConfig', 'main'));
    if (snap.exists()) {
      const data = snap.data() as Partial<HomeConfig>;
      homeConfig = {
        ...DEFAULT_HOME_CONFIG,
        ...data,
        featuredLinkIds: Array.isArray(data.featuredLinkIds) ? data.featuredLinkIds.slice(0, 20) : [],
        featuredGameIds: Array.isArray(data.featuredGameIds) ? data.featuredGameIds.slice(0, 20) : [],
        sectionOrder: sanitizeSectionOrder(data.sectionOrder),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'homeConfig/main');
  }

  let adBanners: AdBanner[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'adBanners'), limit(40)));
    adBanners = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<AdBanner, 'id'>) }))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'adBanners');
  }

  return { homeConfig, adBanners };
}

export async function saveHomeConfig(config: HomeConfig, adminUid: string): Promise<void> {
  const title = config.title.trim().slice(0, 80) || 'Accueil';
  const subtitle = config.subtitle.trim().slice(0, 200);
  const cleanIds = (arr: string[]) =>
    Array.from(new Set(arr.filter((id) => /^[a-zA-Z0-9_-]{1,128}$/.test(id)))).slice(0, 20);

  const payload = {
    title,
    subtitle,
    showCommunities: Boolean(config.showCommunities),
    showAds: Boolean(config.showAds),
    showTools: Boolean(config.showTools),
    showGames: Boolean(config.showGames),
    featuredLinkIds: cleanIds(config.featuredLinkIds),
    featuredGameIds: cleanIds(config.featuredGameIds),
    sectionOrder: sanitizeSectionOrder(config.sectionOrder),
    ownerId: adminUid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'homeConfig', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'homeConfig/main');
  }
}

export interface AdBannerInput {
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
}

function validateAndSanitizeAd(input: AdBannerInput) {
  const title = input.title.trim().slice(0, 100);
  if (!title) throw new Error('Le titre de la publicité est requis.');

  const rawCtaUrl = input.ctaUrl.trim();
  const ctaUrl = sanitizeOptionalHttps(rawCtaUrl);
  if (rawCtaUrl && !ctaUrl) {
    throw new Error('Le lien du bouton d’action doit commencer par https://');
  }

  const imageUrls = (input.imageUrls || [])
    .map(sanitizeMediaUrl)
    .filter((u) => u.length > 0)
    .slice(0, 8);
  const videoUrl = sanitizeMediaUrl(input.videoUrl || '');
  const posterUrl = sanitizeMediaUrl(input.posterUrl || '');

  const mediaType = input.mediaType === 'video' ? ('video' as const) : ('images' as const);
  if (mediaType === 'video' && !videoUrl) {
    throw new Error('Ajoutez une vidéo (téléversée ou URL https://) pour ce format.');
  }
  if (mediaType === 'images' && imageUrls.length === 0) {
    throw new Error('Ajoutez au moins une image pour cette publicité.');
  }

  const autoScrollSeconds = Math.max(
    2,
    Math.min(15, Math.round(Number(input.autoScrollSeconds) || 4)),
  );
  const aspectRatio: '16/9' | '4/3' | '21/9' =
    input.aspectRatio === '4/3' || input.aspectRatio === '21/9' ? input.aspectRatio : '16/9';

  return {
    title,
    sponsorName: input.sponsorName.trim().slice(0, 60),
    badgeLabel: input.badgeLabel.trim().slice(0, 30) || 'Sponsorisé',
    description: input.description.trim().slice(0, 420),
    mediaType,
    imageUrls,
    videoUrl,
    posterUrl,
    autoScrollSeconds,
    ctaLabel: input.ctaLabel.trim().slice(0, 40),
    ctaUrl,
    promoCode: input.promoCode.trim().slice(0, 40),
    accentColor: sanitizeHex(input.accentColor),
    aspectRatio,
    showOnHome: Boolean(input.showOnHome),
    published: Boolean(input.published),
    order: Math.max(0, Math.min(9999, Math.round(Number(input.order) || 0))),
  };
}

export async function createAdBanner(input: AdBannerInput, adminUid: string): Promise<string> {
  const sanitized = validateAndSanitizeAd(input);
  const id = sanitizeSlugId('ad');
  const path = `adBanners/${id}`;
  try {
    await setDoc(doc(db, 'adBanners', id), {
      ...sanitized,
      ownerId: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAdBanner(id: string, input: AdBannerInput): Promise<void> {
  const sanitized = validateAndSanitizeAd(input);
  const path = `adBanners/${id}`;
  try {
    await updateDoc(doc(db, 'adBanners', id), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdBanner(id: string): Promise<void> {
  const path = `adBanners/${id}`;
  try {
    await deleteDoc(doc(db, 'adBanners', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
