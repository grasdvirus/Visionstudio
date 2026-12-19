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
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  DEFAULT_AFFILIATE_LINKS,
  DEFAULT_PROFILE,
  DEFAULT_PROJECTS,
  DEFAULT_SOCIAL_LINKS,
} from '../data/defaultContent';
import type {
  AffiliateLink,
  NewsletterSubscriber,
  ProjectItem,
  SiteProfile,
  SocialLink,
} from '../types';
import {
  sanitizeSlugId,
  validateAffiliateLinkInput,
  validateEmail,
  validateProfileInput,
  validateProjectInput,
  validateSocialInput,
} from '../utils/validation';

export interface PublicPortfolioData {
  profile: SiteProfile;
  affiliateLinks: AffiliateLink[];
  projects: ProjectItem[];
  socialLinks: SocialLink[];
  hasCloudProfile: boolean;
  hasCloudLinks: boolean;
  hasCloudProjects: boolean;
  hasCloudSocials: boolean;
}

function sortByOrder<T extends { order: number; title?: string; platform?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const diff = (a.order ?? 0) - (b.order ?? 0);
    if (diff !== 0) return diff;
    return (a.title || a.platform || '').localeCompare(b.title || b.platform || '');
  });
}

export async function fetchPublicPortfolioData(): Promise<PublicPortfolioData> {
  const [profileRes, linksRes, projectsRes, socialsRes] = await Promise.allSettled([
    getDoc(doc(db, 'siteProfile', 'main')),
    getDocs(query(collection(db, 'affiliateLinks'), where('published', '==', true), limit(50))),
    getDocs(query(collection(db, 'projects'), where('published', '==', true), limit(30))),
    getDocs(query(collection(db, 'socialLinks'), where('published', '==', true), limit(20))),
  ]);

  let profile = DEFAULT_PROFILE;
  let hasCloudProfile = false;
  if (profileRes.status === 'fulfilled' && profileRes.value.exists()) {
    const data = profileRes.value.data() as SiteProfile;
    profile = {
      ...DEFAULT_PROFILE,
      ...data,
      metrics: Array.isArray(data.metrics) ? data.metrics : DEFAULT_PROFILE.metrics,
    };
    hasCloudProfile = true;
  } else if (profileRes.status === 'rejected') {
    console.warn('Site profile read skipped:', profileRes.reason);
  }

  let affiliateLinks = DEFAULT_AFFILIATE_LINKS;
  let hasCloudLinks = false;
  if (linksRes.status === 'fulfilled' && !linksRes.value.empty) {
    affiliateLinks = sortByOrder(
      linksRes.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AffiliateLink, 'id'>) })),
    );
    hasCloudLinks = true;
  } else if (linksRes.status === 'rejected') {
    console.warn('Affiliate links read skipped:', linksRes.reason);
  }

  let projects = DEFAULT_PROJECTS;
  let hasCloudProjects = false;
  if (projectsRes.status === 'fulfilled' && !projectsRes.value.empty) {
    projects = sortByOrder(
      projectsRes.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectItem, 'id'>) })),
    );
    hasCloudProjects = true;
  } else if (projectsRes.status === 'rejected') {
    console.warn('Projects read skipped:', projectsRes.reason);
  }

  let socialLinks = DEFAULT_SOCIAL_LINKS;
  let hasCloudSocials = false;
  if (socialsRes.status === 'fulfilled' && !socialsRes.value.empty) {
    socialLinks = sortByOrder(
      socialsRes.value.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SocialLink, 'id'>) })),
    );
    hasCloudSocials = true;
  } else if (socialsRes.status === 'rejected') {
    console.warn('Social links read skipped:', socialsRes.reason);
  }

  return {
    profile,
    affiliateLinks,
    projects,
    socialLinks,
    hasCloudProfile,
    hasCloudLinks,
    hasCloudProjects,
    hasCloudSocials,
  };
}

export async function fetchAdminAllData(): Promise<{
  profile: SiteProfile | null;
  affiliateLinks: AffiliateLink[];
  projects: ProjectItem[];
  socialLinks: SocialLink[];
  subscribers: NewsletterSubscriber[];
}> {
  let profile: SiteProfile | null = null;
  try {
    const snap = await getDoc(doc(db, 'siteProfile', 'main'));
    if (snap.exists()) {
      profile = snap.data() as SiteProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'siteProfile/main');
  }

  let affiliateLinks: AffiliateLink[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'affiliateLinks'), limit(100)));
    affiliateLinks = sortByOrder(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AffiliateLink, 'id'>) })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'affiliateLinks');
  }

  let projects: ProjectItem[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'projects'), limit(60)));
    projects = sortByOrder(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectItem, 'id'>) })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'projects');
  }

  let socialLinks: SocialLink[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'socialLinks'), limit(40)));
    socialLinks = sortByOrder(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SocialLink, 'id'>) })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'socialLinks');
  }

  let subscribers: NewsletterSubscriber[] = [];
  try {
    const snap = await getDocs(query(collection(db, 'newsletterSubscribers'), limit(200)));
    subscribers = snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<NewsletterSubscriber, 'id'>) }))
      .sort((a, b) => {
        const aSec =
          a.createdAt && typeof a.createdAt === 'object' && 'seconds' in a.createdAt
            ? a.createdAt.seconds
            : 0;
        const bSec =
          b.createdAt && typeof b.createdAt === 'object' && 'seconds' in b.createdAt
            ? b.createdAt.seconds
            : 0;
        return bSec - aSec;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'newsletterSubscribers');
  }

  return { profile, affiliateLinks, projects, socialLinks, subscribers };
}

export async function saveSiteProfile(profile: SiteProfile, adminUid: string): Promise<void> {
  const { error, sanitized } = validateProfileInput(profile);
  if (error) throw new Error(error);
  const path = 'siteProfile/main';
  try {
    await setDoc(doc(db, 'siteProfile', 'main'), {
      ...sanitized,
      ownerId: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createAffiliateLink(
  input: Omit<AffiliateLink, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'providerDomain'>,
  adminUid: string,
): Promise<string> {
  const { error, sanitized } = validateAffiliateLinkInput(input);
  if (error) throw new Error(error);
  const id = sanitizeSlugId('link');
  const path = `affiliateLinks/${id}`;
  try {
    await setDoc(doc(db, 'affiliateLinks', id), {
      ...sanitized,
      ownerId: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateAffiliateLink(
  id: string,
  input: Omit<AffiliateLink, 'id' | 'ownerId' | 'createdAt' | 'updatedAt' | 'providerDomain'>,
): Promise<void> {
  const { error, sanitized } = validateAffiliateLinkInput(input);
  if (error) throw new Error(error);
  const path = `affiliateLinks/${id}`;
  try {
    await updateDoc(doc(db, 'affiliateLinks', id), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAffiliateLink(id: string): Promise<void> {
  const path = `affiliateLinks/${id}`;
  try {
    await deleteDoc(doc(db, 'affiliateLinks', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createProject(
  input: Omit<ProjectItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  adminUid: string,
): Promise<string> {
  const { error, sanitized } = validateProjectInput(input);
  if (error) throw new Error(error);
  const id = sanitizeSlugId('project');
  const path = `projects/${id}`;
  try {
    await setDoc(doc(db, 'projects', id), {
      ...sanitized,
      ownerId: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateProject(
  id: string,
  input: Omit<ProjectItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const { error, sanitized } = validateProjectInput(input);
  if (error) throw new Error(error);
  const path = `projects/${id}`;
  try {
    await updateDoc(doc(db, 'projects', id), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteProject(id: string): Promise<void> {
  const path = `projects/${id}`;
  try {
    await deleteDoc(doc(db, 'projects', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createSocialLink(
  input: Omit<SocialLink, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  adminUid: string,
): Promise<string> {
  const { error, sanitized } = validateSocialInput(input);
  if (error) throw new Error(error);
  const id = sanitizeSlugId('social');
  const path = `socialLinks/${id}`;
  try {
    await setDoc(doc(db, 'socialLinks', id), {
      ...sanitized,
      ownerId: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateSocialLink(
  id: string,
  input: Omit<SocialLink, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const { error, sanitized } = validateSocialInput(input);
  if (error) throw new Error(error);
  const path = `socialLinks/${id}`;
  try {
    await updateDoc(doc(db, 'socialLinks', id), {
      ...sanitized,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSocialLink(id: string): Promise<void> {
  const path = `socialLinks/${id}`;
  try {
    await deleteDoc(doc(db, 'socialLinks', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function subscribeToNewsletter(
  email: string,
  source: 'portfolio_footer' | 'portfolio_hero' = 'portfolio_footer',
): Promise<void> {
  const errMsg = validateEmail(email);
  if (errMsg) throw new Error(errMsg);
  const id = sanitizeSlugId('sub');
  const path = `newsletterSubscribers/${id}`;
  try {
    await setDoc(doc(db, 'newsletterSubscribers', id), {
      email: email.trim().toLowerCase(),
      source,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteSubscriber(id: string): Promise<void> {
  const path = `newsletterSubscribers/${id}`;
  try {
    await deleteDoc(doc(db, 'newsletterSubscribers', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function seedDemoContent(adminUid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    const { sanitized: safeProfile } = validateProfileInput(DEFAULT_PROFILE);
    batch.set(doc(db, 'siteProfile', 'main'), {
      ...safeProfile,
      ownerId: adminUid,
      updatedAt: serverTimestamp(),
    });

    for (const item of DEFAULT_AFFILIATE_LINKS) {
      const { sanitized } = validateAffiliateLinkInput(item);
      batch.set(doc(db, 'affiliateLinks', item.id), {
        ...sanitized,
        ownerId: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const proj of DEFAULT_PROJECTS) {
      const { sanitized } = validateProjectInput(proj);
      batch.set(doc(db, 'projects', proj.id), {
        ...sanitized,
        ownerId: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const soc of DEFAULT_SOCIAL_LINKS) {
      const { sanitized } = validateSocialInput(soc);
      batch.set(doc(db, 'socialLinks', soc.id), {
        ...sanitized,
        ownerId: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch_seed');
  }
}
