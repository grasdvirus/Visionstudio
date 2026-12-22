import {
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type { ChatCommunity } from '../types';

export const GENERAL_COMMUNITY_ID = 'general';

export const COMMUNITY_COLORS = [
  '#111315',
  '#1D9BF0',
  '#10B981',
  '#7C3AED',
  '#F59E0B',
  '#E11D48',
  '#0EA5E9',
  '#14B8A6',
] as const;

function slugifyCommunity(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return cleaned.length >= 2 ? cleaned : 'communaute';
}

export function subscribeChatCommunities(
  onData: (communities: ChatCommunity[]) => void,
): Unsubscribe {
  const minDate = Timestamp.fromMillis(1704067200000);
  const q = query(
    collection(db, 'chatCommunities'),
    where('createdAt', '>=', minDate),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatCommunity, 'id'>),
        }))
        .sort((a, b) => (b.membersCount || 0) - (a.membersCount || 0));
      onData(items);
    },
    (error) => {
      console.error('Communities listener error:', error);
    },
  );
}

export function subscribeUserJoinedCommunities(
  userId: string,
  onData: (joinedIds: Set<string>) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'users', userId, 'joinedCommunities'),
    where('userId', '==', userId),
    limit(100),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(new Set(snapshot.docs.map((d) => d.id)));
    },
    (error) => {
      console.error('Joined communities listener error:', error);
    },
  );
}

export interface CreateCommunityInput {
  name: string;
  description: string;
  colorHex: string;
  avatarUrl?: string;
}

export async function createChatCommunity(
  user: User,
  input: CreateCommunityInput,
): Promise<ChatCommunity> {
  if (!user.emailVerified) {
    throw new Error('Votre compte Google doit être vérifié pour créer une communauté.');
  }
  const name = input.name.trim().slice(0, 40);
  if (name.length < 2) {
    throw new Error('Le nom de la communauté doit comporter au moins 2 caractères.');
  }
  const slugBase = slugifyCommunity(name);
  const shortSuffix = Math.random().toString(36).slice(2, 6);
  const id = `${slugBase}-${shortSuffix}`.slice(0, 64).replace(/[^a-z0-9-]/g, '');
  const slug = slugBase;
  const colorHex = /^#[0-9a-fA-F]{6}$/.test(input.colorHex) ? input.colorHex : '#1D9BF0';
  const rawAvatar = (input.avatarUrl || '').trim();
  const avatarUrl = rawAvatar.startsWith('https://') && rawAvatar.length <= 600 ? rawAvatar : '';
  const description = input.description.trim().slice(0, 240);
  const creatorName = (user.displayName || user.email?.split('@')[0] || 'Membre').slice(0, 60);

  const communityRef = doc(db, 'chatCommunities', id);
  const memberRef = doc(db, 'chatCommunities', id, 'members', user.uid);
  const userJoinedRef = doc(db, 'users', user.uid, 'joinedCommunities', id);

  try {
    await setDoc(communityRef, {
      name,
      slug,
      description,
      avatarUrl,
      colorHex,
      membersCount: 0,
      creatorUid: user.uid,
      creatorName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Automatically subscribe creator
    const batch = writeBatch(db);
    batch.set(memberRef, {
      memberUid: user.uid,
      createdAt: serverTimestamp(),
    });
    batch.set(userJoinedRef, {
      userId: user.uid,
      communityId: id,
      createdAt: serverTimestamp(),
    });
    batch.update(communityRef, {
      membersCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      id,
      name,
      slug,
      description,
      avatarUrl,
      colorHex,
      membersCount: 1,
      creatorUid: user.uid,
      creatorName,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `chatCommunities/${id}`);
  }
}

export async function toggleJoinCommunity(
  user: User,
  communityId: string,
  currentlyJoined: boolean,
): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Votre compte Google doit être vérifié pour rejoindre une communauté.');
  }
  const communityRef = doc(db, 'chatCommunities', communityId);
  const memberRef = doc(db, 'chatCommunities', communityId, 'members', user.uid);
  const userJoinedRef = doc(db, 'users', user.uid, 'joinedCommunities', communityId);

  try {
    const batch = writeBatch(db);
    if (currentlyJoined) {
      batch.delete(memberRef);
      batch.delete(userJoinedRef);
      batch.update(communityRef, {
        membersCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(memberRef, {
        memberUid: user.uid,
        createdAt: serverTimestamp(),
      });
      batch.set(userJoinedRef, {
        userId: user.uid,
        communityId,
        createdAt: serverTimestamp(),
      });
      batch.update(communityRef, {
        membersCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `chatCommunities/${communityId}`);
  }
}

export async function deleteChatCommunity(communityId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'chatCommunities', communityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `chatCommunities/${communityId}`);
  }
}
