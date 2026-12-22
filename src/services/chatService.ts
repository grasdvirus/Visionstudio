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
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, isVerifiedAdminEmail, OperationType } from '../lib/firebase';
import type { ChatMessage, PublicProfile, SavedMessage } from '../types';
import { sanitizeSlugId } from '../utils/validation';

export const CHAT_TEXT_MAX_LENGTH = 500;
export const CHAT_REPLY_SNIPPET_LENGTH = 140;
export const CHAT_PREVIEW_LIMIT = 10;
export const CHAT_FULL_LIMIT = 100;
export const CHAT_RETENTION_DAYS = 30;

export function toMillis(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'object') {
    const maybe = value as { toMillis?: () => number; seconds?: number; nanoseconds?: number };
    if (typeof maybe.toMillis === 'function') {
      try {
        return maybe.toMillis();
      } catch {
        return 0;
      }
    }
    if (typeof maybe.seconds === 'number') {
      return maybe.seconds * 1000 + Math.round((maybe.nanoseconds ?? 0) / 1e6);
    }
  }
  return 0;
}

export function formatRelativeTimeFr(value: unknown): string {
  const ms = toMillis(value);
  if (!ms) return 'À l’instant';
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 45) return 'À l’instant';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `il y a ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `il y a ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `il y a ${diffDays} j`;
  return new Date(ms).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function buildAuthorProfile(
  user: User,
  publicProfile?: PublicProfile | null,
): {
  authorName: string;
  authorHandle: string;
  authorPhotoUrl: string;
} {
  if (publicProfile && publicProfile.displayName.trim()) {
    const rawPhoto = (publicProfile.photoUrl || user.photoURL || '').trim();
    return {
      authorName: publicProfile.displayName.trim().slice(0, 60),
      authorHandle: (publicProfile.handle || '@membre').trim().slice(0, 40),
      authorPhotoUrl: rawPhoto.startsWith('https://') && rawPhoto.length <= 600 ? rawPhoto : '',
    };
  }

  const rawName = (user.displayName || '').trim();
  const fallbackFromEmail = (user.email || '').split('@')[0]?.trim() || 'Membre';
  const authorName = (rawName || fallbackFromEmail).slice(0, 60);

  const normalizedHandle = (rawName || fallbackFromEmail)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]/g, '');
  const uidTag = user.uid.slice(0, 4).toLowerCase().replace(/[^a-z0-9]/g, '');
  const baseHandle = normalizedHandle.slice(0, 32) || `membre${uidTag}`;
  const authorHandle = `@${baseHandle}`.slice(0, 40);

  const rawPhoto = (user.photoURL || '').trim();
  const authorPhotoUrl = rawPhoto.startsWith('https://') && rawPhoto.length <= 600 ? rawPhoto : '';

  return { authorName, authorHandle, authorPhotoUrl };
}

export function subscribeChatPreview(
  onData: (messages: ChatMessage[], hasMore: boolean) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const minDate = Timestamp.fromMillis(1704067200000); // 2024-01-01 UTC
  const q = query(
    collection(db, 'chatMessages'),
    where('createdAt', '>=', minDate),
    orderBy('createdAt', 'desc'),
    limit(CHAT_PREVIEW_LIMIT + 1),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const docs = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ChatMessage, 'id'>),
      }));
      const hasMore = docs.length > CHAT_PREVIEW_LIMIT;
      onData(docs.slice(0, CHAT_PREVIEW_LIMIT), hasMore);
    },
    (error) => {
      console.error('Chat preview listener error:', error);
      onError?.(error);
    },
  );
}

export function subscribeChatFullPage(
  onData: (messages: ChatMessage[]) => void,
  onError?: (err: unknown) => void,
  communityId: string = 'general',
): Unsubscribe {
  const isGeneral = !communityId || communityId === 'general';
  const cutoff = Timestamp.fromMillis(Date.now() - CHAT_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const q = isGeneral
    ? query(
        collection(db, 'chatMessages'),
        where('createdAt', '>=', cutoff),
        orderBy('createdAt', 'desc'),
        limit(CHAT_FULL_LIMIT),
      )
    : query(
        collection(db, 'chatMessages'),
        where('communityId', '==', communityId),
        limit(CHAT_FULL_LIMIT),
      );

  return onSnapshot(
    q,
    (snapshot) => {
      const cutoffMs = Date.now() - CHAT_RETENTION_DAYS * 24 * 60 * 60 * 1000;
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }))
        .filter((msg) => {
          const ms = toMillis(msg.createdAt);
          if (ms !== 0 && ms < cutoffMs) return false;
          if (isGeneral) {
            return !msg.communityId || msg.communityId === 'general';
          }
          return msg.communityId === communityId;
        })
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (error) => {
      console.error('Chat full page listener error:', error);
      onError?.(error);
    },
  );
}

export const CHAT_PINNED_LIMIT = 20;
const MIN_QUERY_EPOCH_MS = 1704067200000; // 2024-01-01 UTC

export function subscribePinnedMessages(
  onData: (messages: ChatMessage[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'chatMessages'),
    where('isPinned', '==', true),
    limit(CHAT_PINNED_LIMIT),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }))
        .sort((a, b) => {
          const pinDiff = (b.pinnedAtMs || 0) - (a.pinnedAtMs || 0);
          if (pinDiff !== 0) return pinDiff;
          return toMillis(b.createdAt) - toMillis(a.createdAt);
        });
      onData(items);
    },
    (error) => {
      console.error('Pinned messages listener error:', error);
      onError?.(error);
    },
  );
}

export function subscribeUnreadMessagesSince(
  sinceMs: number,
  onData: (messages: ChatMessage[], capped: boolean) => void,
): Unsubscribe {
  const safeSinceMs = Math.max(MIN_QUERY_EPOCH_MS, sinceMs);
  const q = query(
    collection(db, 'chatMessages'),
    where('createdAt', '>', Timestamp.fromMillis(safeSinceMs)),
    orderBy('createdAt', 'desc'),
    limit(CHAT_FULL_LIMIT),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ChatMessage, 'id'>),
      }));
      onData(items, items.length >= CHAT_FULL_LIMIT);
    },
    (error) => {
      console.error('Unread messages listener error:', error);
    },
  );
}

export function subscribeUserChatLikes(
  userId: string,
  onData: (likedIds: Set<string>) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'users', userId, 'chatLikes'),
    where('userId', '==', userId),
    limit(200),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      onData(new Set(snapshot.docs.map((d) => d.id)));
    },
    (error) => {
      console.error('User likes listener error:', error);
    },
  );
}

export function subscribeUserSavedMessages(
  userId: string,
  onData: (saved: SavedMessage[]) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'users', userId, 'savedMessages'),
    where('userId', '==', userId),
    limit(150),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SavedMessage, 'id'>),
        }))
        .sort((a, b) => toMillis(b.savedAt) - toMillis(a.savedAt));
      onData(items);
    },
    (error) => {
      console.error('User saved messages listener error:', error);
    },
  );
}

export interface SendChatOptions {
  publicProfile?: PublicProfile | null;
  replyTo?: ChatMessage | null;
  communityId?: string;
}

export async function sendChatMessage(
  user: User,
  rawText: string,
  options?: SendChatOptions,
): Promise<void> {
  const text = rawText.trim().slice(0, CHAT_TEXT_MAX_LENGTH);
  if (!text) {
    throw new Error('Écrivez un message avant de publier.');
  }
  if (!user.emailVerified) {
    throw new Error('Votre compte Google doit être vérifié pour publier.');
  }

  const { authorName, authorHandle, authorPhotoUrl } = buildAuthorProfile(
    user,
    options?.publicProfile,
  );
  const isVerifiedAuthor = isVerifiedAdminEmail(user);
  const replyTo = options?.replyTo;
  const communityId = options?.communityId?.trim() || 'general';
  const id = sanitizeSlugId('msg');
  const path = `chatMessages/${id}`;

  const payload: Record<string, unknown> = {
    authorUid: user.uid,
    authorName,
    authorHandle,
    authorPhotoUrl,
    isVerifiedAuthor,
    communityId: communityId.slice(0, 128),
    text,
    likesCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (replyTo) {
    payload.replyToId = replyTo.id.slice(0, 128);
    payload.replyToAuthorName = replyTo.authorName.slice(0, 60);
    payload.replyToAuthorHandle = replyTo.authorHandle.slice(0, 40);
    payload.replyToText = replyTo.text.replace(/\s+/g, ' ').trim().slice(0, CHAT_REPLY_SNIPPET_LENGTH);
  }

  try {
    await setDoc(doc(db, 'chatMessages', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteChatMessage(messageId: string): Promise<void> {
  const path = `chatMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'chatMessages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function togglePinMessage(
  messageId: string,
  currentlyPinned: boolean,
): Promise<void> {
  const path = `chatMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'chatMessages', messageId), {
      isPinned: !currentlyPinned,
      pinnedAtMs: currentlyPinned ? 0 : Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleLikeMessage(
  user: User,
  messageId: string,
  currentlyLiked: boolean,
): Promise<void> {
  const path = `chatMessages/${messageId}`;
  try {
    const batch = writeBatch(db);
    const msgRef = doc(db, 'chatMessages', messageId);
    const msgLikeRef = doc(db, 'chatMessages', messageId, 'likes', user.uid);
    const userLikeRef = doc(db, 'users', user.uid, 'chatLikes', messageId);

    if (currentlyLiked) {
      batch.delete(msgLikeRef);
      batch.delete(userLikeRef);
      batch.update(msgRef, {
        likesCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(msgLikeRef, {
        userId: user.uid,
        createdAt: serverTimestamp(),
      });
      batch.set(userLikeRef, {
        userId: user.uid,
        messageId,
        createdAt: serverTimestamp(),
      });
      batch.update(msgRef, {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleSaveMessage(
  user: User,
  message: ChatMessage,
  currentlySaved: boolean,
): Promise<void> {
  const path = `users/${user.uid}/savedMessages/${message.id}`;
  try {
    const savedRef = doc(db, 'users', user.uid, 'savedMessages', message.id);
    if (currentlySaved) {
      await deleteDoc(savedRef);
    } else {
      await setDoc(savedRef, {
        userId: user.uid,
        messageId: message.id,
        authorName: message.authorName.slice(0, 60),
        authorHandle: message.authorHandle.slice(0, 40),
        authorPhotoUrl: message.authorPhotoUrl.startsWith('https://')
          ? message.authorPhotoUrl.slice(0, 600)
          : '',
        isVerifiedAuthor: Boolean(message.isVerifiedAuthor),
        text: message.text.slice(0, CHAT_TEXT_MAX_LENGTH),
        messageCreatedAtMs: toMillis(message.createdAt) || Date.now(),
        savedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeSavedMessage(user: User, messageId: string): Promise<void> {
  const path = `users/${user.uid}/savedMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'savedMessages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
