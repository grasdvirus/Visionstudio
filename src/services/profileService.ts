import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, isVerifiedAdminEmail, OperationType } from '../lib/firebase';
import type { PublicProfile } from '../types';

export const PROFILE_LIMITS = {
  displayName: 60,
  handle: 40,
  headline: 100,
  domain: 60,
  skill: 30,
  skillsCount: 8,
  bio: 400,
  location: 80,
  url: 600,
} as const;

export const SUGGESTED_DOMAINS = [
  'IA & Automatisation',
  'Développement & Cloud',
  'Design & Création',
  'SaaS & Produit',
  'Marketing & Croissance',
  'Contenu & Vidéo',
  'E-commerce',
  'Entrepreneuriat',
] as const;

export function buildDefaultHandle(user: Pick<User, 'displayName' | 'email' | 'uid'>): string {
  const rawName = (user.displayName || '').trim();
  const fallback = (user.email || '').split('@')[0]?.trim() || 'membre';
  const cleaned = (rawName || fallback)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]/g, '');
  const uidTag = user.uid.slice(0, 4).toLowerCase().replace(/[^a-z0-9]/g, '');
  return `@${(cleaned.slice(0, 32) || `membre${uidTag}`)}`.slice(0, PROFILE_LIMITS.handle);
}

export function normalizeHandle(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .replace(/^@+/, '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, PROFILE_LIMITS.handle - 1);
  if (!cleaned) return fallback;
  return `@${cleaned}`;
}

function sanitizeOptionalHttps(url: string): string {
  const trimmed = url.trim().slice(0, PROFILE_LIMITS.url);
  if (!trimmed) return '';
  if (trimmed.startsWith('https://') && trimmed.length >= 8) return trimmed;
  if (!/^https?:\/\//i.test(trimmed) && /^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
    return `https://${trimmed}`.slice(0, PROFILE_LIMITS.url);
  }
  return '';
}

export function subscribePublicProfile(
  userId: string,
  onData: (profile: PublicProfile | null) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'publicProfiles', userId),
    (snapshot) => {
      if (snapshot.exists()) {
        onData(snapshot.data() as PublicProfile);
      } else {
        onData(null);
      }
    },
    (error) => {
      console.error('Public profile listener error:', error);
    },
  );
}

export async function fetchPublicProfile(userId: string): Promise<PublicProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'publicProfiles', userId));
    return snap.exists() ? (snap.data() as PublicProfile) : null;
  } catch (error) {
    console.error('Fetch public profile error:', error);
    return null;
  }
}

export function subscribeUserFollowing(
  userId: string,
  onData: (followingIds: Set<string>) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'users', userId, 'following'),
    where('userId', '==', userId),
    limit(200),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(new Set(snapshot.docs.map((d) => d.id)));
    },
    (error) => {
      console.error('User following listener error:', error);
    },
  );
}

export interface SavePublicProfileInput {
  displayName: string;
  handle: string;
  headline: string;
  domain: string;
  skills: string[];
  bio: string;
  location: string;
  websiteUrl: string;
}

export async function saveMyPublicProfile(
  user: User,
  input: SavePublicProfileInput,
): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Votre compte Google doit être vérifié pour enregistrer votre profil.');
  }

  const displayName = input.displayName.trim().slice(0, PROFILE_LIMITS.displayName);
  if (!displayName) {
    throw new Error('Veuillez renseigner votre nom affiché.');
  }

  const rawWebsite = input.websiteUrl.trim();
  const websiteUrl = sanitizeOptionalHttps(rawWebsite);
  if (rawWebsite && !websiteUrl) {
    throw new Error('Le lien du site web doit être une adresse https:// valide.');
  }

  const skills = Array.from(
    new Set(
      (input.skills || [])
        .map((s) => s.trim().slice(0, PROFILE_LIMITS.skill))
        .filter((s) => s.length > 0),
    ),
  ).slice(0, PROFILE_LIMITS.skillsCount);

  const photoUrl =
    user.photoURL && user.photoURL.startsWith('https://')
      ? user.photoURL.slice(0, PROFILE_LIMITS.url)
      : '';
  const handle = normalizeHandle(input.handle, buildDefaultHandle(user));
  const isVerified = isVerifiedAdminEmail(user);

  const profileRef = doc(db, 'publicProfiles', user.uid);
  const path = `publicProfiles/${user.uid}`;

  try {
    const existingSnap = await getDoc(profileRef);
    const baseFields = {
      displayName,
      handle,
      photoUrl,
      headline: input.headline.trim().slice(0, PROFILE_LIMITS.headline),
      domain: input.domain.trim().slice(0, PROFILE_LIMITS.domain),
      skills,
      bio: input.bio.trim().slice(0, PROFILE_LIMITS.bio),
      location: input.location.trim().slice(0, PROFILE_LIMITS.location),
      websiteUrl,
      isVerified,
      updatedAt: serverTimestamp(),
    };

    if (existingSnap.exists()) {
      await updateDoc(profileRef, baseFields);
    } else {
      await setDoc(profileRef, {
        userId: user.uid,
        ...baseFields,
        followersCount: 0,
        followingCount: 0,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleFollowMember(
  user: User,
  targetUid: string,
  currentlyFollowing: boolean,
): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Votre compte Google doit être vérifié pour suivre un membre.');
  }
  if (user.uid === targetUid) {
    return;
  }

  const targetProfileRef = doc(db, 'publicProfiles', targetUid);
  const myProfileRef = doc(db, 'publicProfiles', user.uid);
  const targetFollowerRef = doc(db, 'publicProfiles', targetUid, 'followers', user.uid);
  const myFollowingRef = doc(db, 'users', user.uid, 'following', targetUid);

  try {
    const [targetSnap, mySnap] = await Promise.all([
      getDoc(targetProfileRef),
      getDoc(myProfileRef),
    ]);

    const batch = writeBatch(db);

    if (currentlyFollowing) {
      batch.delete(myFollowingRef);
      if (targetSnap.exists()) {
        batch.delete(targetFollowerRef);
        const currentFollowers = Number(targetSnap.data()?.followersCount || 0);
        if (currentFollowers > 0) {
          batch.update(targetProfileRef, {
            followersCount: increment(-1),
            updatedAt: serverTimestamp(),
          });
        }
      }
      if (mySnap.exists()) {
        const currentFollowing = Number(mySnap.data()?.followingCount || 0);
        if (currentFollowing > 0) {
          batch.update(myProfileRef, {
            followingCount: increment(-1),
            updatedAt: serverTimestamp(),
          });
        }
      }
    } else {
      batch.set(myFollowingRef, {
        userId: user.uid,
        targetUid,
        createdAt: serverTimestamp(),
      });
      if (targetSnap.exists()) {
        batch.set(targetFollowerRef, {
          followerUid: user.uid,
          createdAt: serverTimestamp(),
        });
        batch.update(targetProfileRef, {
          followersCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
      if (mySnap.exists()) {
        batch.update(myProfileRef, {
          followingCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    // Fallback if follower doc state went out of sync
    if (!currentlyFollowing) {
      try {
        await setDoc(myFollowingRef, {
          userId: user.uid,
          targetUid,
          createdAt: serverTimestamp(),
        });
        return;
      } catch {
        handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/following/${targetUid}`);
      }
    } else {
      try {
        await deleteDoc(myFollowingRef);
        return;
      } catch {
        handleFirestoreError(error, OperationType.DELETE, `users/${user.uid}/following/${targetUid}`);
      }
    }
    handleFirestoreError(error, OperationType.WRITE, `publicProfiles/${targetUid}`);
  }
}
