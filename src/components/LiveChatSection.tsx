import { useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  Bell,
  Bookmark,
  CheckCheck,
  Copy,
  CornerUpLeft,
  Heart,
  LogIn,
  MessageCircle,
  Pin,
  PinOff,
  Send,
  Trash2,
  UserCheck,
  UserCog,
  UserPlus,
  X,
} from 'lucide-react';
import type { ChatMessage, PublicProfile } from '../types';
import {
  CHAT_PREVIEW_LIMIT,
  CHAT_TEXT_MAX_LENGTH,
  deleteChatMessage,
  formatRelativeTimeFr,
  sendChatMessage,
  toggleLikeMessage,
  togglePinMessage,
  toggleSaveMessage,
  toMillis,
} from '../services/chatService';
import { toggleFollowMember } from '../services/profileService';
import { formatAwayDurationFr } from '../utils/chatUnread';
import { isVerifiedAdminEmail } from '../lib/firebase';
import { VerifiedBadge } from './VerifiedBadge';
import { PinnedMessagesCarousel } from './PinnedMessagesCarousel';
import { EDITORIAL_EASE } from './MotionPrimitives';
import type { MemberModalTarget } from './MemberProfileModal';

type FeedScope = 'general' | 'following';

interface LiveChatFeedProps {
  messages: ChatMessage[];
  pinnedMessages?: ChatMessage[];
  communityId?: string;
  loading: boolean;
  hasMore?: boolean;
  unreadCount?: number;
  unreadCapped?: boolean;
  unreadSinceMs?: number | null;
  onMarkAllRead?: () => void;
  user: User | null;
  myPublicProfile: PublicProfile | null;
  likedIds: Set<string>;
  savedIds: Set<string>;
  followingIds: Set<string>;
  onSignIn: () => Promise<void>;
  onNotify: (msg: string) => void;
  onOpenFullChat?: () => void;
  onOpenMemberProfile: (target: MemberModalTarget) => void;
  showComposer?: boolean;
  showScopeBar?: boolean;
  emptyTitle?: string;
  emptySubtitle?: string;
}

export function LiveChatFeed({
  messages,
  pinnedMessages = [],
  communityId = 'general',
  loading,
  hasMore = false,
  unreadCount = 0,
  unreadCapped = false,
  unreadSinceMs = null,
  onMarkAllRead,
  user,
  myPublicProfile,
  likedIds,
  savedIds,
  followingIds,
  onSignIn,
  onNotify,
  onOpenFullChat,
  onOpenMemberProfile,
  showComposer = true,
  showScopeBar = true,
  emptyTitle = 'Aucun message pour l’instant',
  emptySubtitle = 'Soyez le premier à lancer la discussion en direct.',
}: LiveChatFeedProps) {
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [scope, setScope] = useState<FeedScope>('general');
  const [sending, setSending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const isAdmin = isVerifiedAdminEmail(user);

  const visibleMessages =
    scope === 'following'
      ? messages.filter((m) => followingIds.has(m.authorUid))
      : messages;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!user) {
      await onSignIn();
      return;
    }
    if (!draft.trim()) {
      setErrorMsg('Écrivez un message avant de publier.');
      return;
    }
    setSending(true);
    try {
      await sendChatMessage(user, draft, {
        publicProfile: myPublicProfile,
        replyTo,
        communityId,
      });
      setDraft('');
      setReplyTo(null);
      onMarkAllRead?.();
      onNotify(replyTo ? 'Réponse publiée.' : 'Message publié en direct.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Impossible de publier ce message.',
      );
    } finally {
      setSending(false);
    }
  };

  const handleStartReply = (msg: ChatMessage) => {
    if (!user) {
      onNotify('Connectez-vous avec Google pour répondre.');
      return;
    }
    setReplyTo(msg);
    textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 180);
  };

  const handleJumpToMessage = (messageId: string) => {
    const el = document.getElementById(`chat-msg-${messageId}`);
    if (!el) {
      onNotify('Message parent hors de la liste affichée.');
      return;
    }
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedId(messageId);
    window.setTimeout(() => {
      setHighlightedId((prev) => (prev === messageId ? null : prev));
    }, 1600);
  };

  const handleQuickFollow = async (msg: ChatMessage) => {
    if (!user) {
      onNotify('Connectez-vous avec Google pour suivre un membre.');
      return;
    }
    if (!user.emailVerified) {
      onNotify('Votre compte Google doit être vérifié.');
      return;
    }
    if (user.uid === msg.authorUid) return;
    const key = `follow-${msg.authorUid}`;
    if (busyId === key) return;
    const isFollowing = followingIds.has(msg.authorUid);
    setBusyId(key);
    try {
      await toggleFollowMember(user, msg.authorUid, isFollowing);
      onNotify(
        isFollowing
          ? `Désabonné de ${msg.authorName}.`
          : `Vous suivez désormais ${msg.authorName}.`,
      );
    } catch {
      onNotify('Action impossible pour le moment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleLike = async (msg: ChatMessage) => {
    if (!user) {
      onNotify('Connectez-vous avec Google pour liker.');
      return;
    }
    if (!user.emailVerified) {
      onNotify('Votre compte Google doit être vérifié.');
      return;
    }
    if (busyId === `like-${msg.id}`) return;
    setBusyId(`like-${msg.id}`);
    try {
      await toggleLikeMessage(user, msg.id, likedIds.has(msg.id));
    } catch {
      onNotify('Action impossible pour le moment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleSave = async (msg: ChatMessage) => {
    if (!user) {
      onNotify('Connectez-vous avec Google pour enregistrer.');
      return;
    }
    if (!user.emailVerified) {
      onNotify('Votre compte Google doit être vérifié.');
      return;
    }
    if (busyId === `save-${msg.id}`) return;
    const isSaved = savedIds.has(msg.id);
    setBusyId(`save-${msg.id}`);
    try {
      await toggleSaveMessage(user, msg, isSaved);
      onNotify(isSaved ? 'Retiré des enregistrés.' : 'Message enregistré.');
    } catch {
      onNotify('Impossible d’enregistrer ce message.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Message copié.');
    } catch {
      onNotify('Copie impossible.');
    }
  };

  const handleDelete = async (msg: ChatMessage) => {
    if (!user) return;
    if (busyId === `del-${msg.id}`) return;
    setBusyId(`del-${msg.id}`);
    try {
      await deleteChatMessage(msg.id);
      if (replyTo?.id === msg.id) setReplyTo(null);
      onNotify('Message supprimé.');
    } catch {
      onNotify('Suppression refusée.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenMyProfileEdit = () => {
    if (!user) return;
    onOpenMemberProfile({
      userId: user.uid,
      fallbackName: myPublicProfile?.displayName || user.displayName || 'Membre',
      fallbackHandle: myPublicProfile?.handle || '@membre',
      fallbackPhotoUrl: myPublicProfile?.photoUrl || user.photoURL || '',
      fallbackVerified: isAdmin,
      startInEdit: true,
    });
  };

  const handleTogglePin = async (msg: ChatMessage) => {
    if (!isAdmin) return;
    const key = `pin-${msg.id}`;
    if (busyId === key) return;
    const currentlyPinned = Boolean(msg.isPinned);
    setBusyId(key);
    try {
      await togglePinMessage(msg.id, currentlyPinned);
      onNotify(currentlyPinned ? 'Message retiré des épinglés.' : 'Message épinglé en haut du chat.');
    } catch {
      onNotify('Impossible de modifier l’épinglage.');
    } finally {
      setBusyId(null);
    }
  };

  const unreadLabel = unreadCapped ? `${unreadCount}+` : String(unreadCount);

  return (
    <div className="space-y-3.5">
      {/* Admin pinned messages (general channel) */}
      {communityId === 'general' && (
        <PinnedMessagesCarousel
          messages={pinnedMessages}
          isAdmin={isAdmin}
          busyPinId={busyId}
          onTogglePin={(msg) => void handleTogglePin(msg)}
          onOpenAuthor={onOpenMemberProfile}
          onJumpToMessage={handleJumpToMessage}
        />
      )}

      {/* Accurate unread messages banner for returning visitors */}
      <AnimatePresence>
        {unreadCount > 0 && (
          <motion.div
            key="unread-banner"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
            role="status"
            aria-live="polite"
            className="ui-card px-3.5 py-2.5 border-[#1D9BF0]/35 bg-[#EBF4FF] flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-full bg-[#1D9BF0] text-white flex items-center justify-center shrink-0">
                <Bell className="w-3.5 h-3.5" strokeWidth={2.5} />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] sm:text-[13px] font-bold text-[#0F172A] leading-tight">
                  {unreadCount === 1
                    ? '1 nouveau message vous attend'
                    : `${unreadLabel} nouveaux messages vous attendent`}
                </p>
                {unreadSinceMs && (
                  <p className="text-[11px] font-bold text-[#1D4ED8] mt-0.5 truncate">
                    Depuis votre absence ({formatAwayDurationFr(unreadSinceMs)})
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onOpenFullChat && unreadCount > CHAT_PREVIEW_LIMIT && (
                <button
                  type="button"
                  onClick={onOpenFullChat}
                  className="h-8 px-3 rounded-full bg-[#1D9BF0] text-white text-[11.5px] font-bold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  Voir tout
                </button>
              )}
              {onMarkAllRead && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-white text-[#111315] border border-[#1D9BF0]/25 text-[11.5px] font-bold hover:bg-[#F4F6F8] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CheckCheck className="w-3.5 h-3.5 text-[#1D9BF0]" strokeWidth={2.5} />
                  <span>Tout lu</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2-tab scope bar: Général / Abonnements */}
      {showScopeBar && (
        <div
          role="tablist"
          aria-label="Filtrer les messages du chat"
          className="ui-card p-1.5 flex items-center gap-1.5"
        >
          {(
            [
              { key: 'general', label: 'Général' },
              { key: 'following', label: `Abonnements (${followingIds.size})` },
            ] as const
          ).map((item) => {
            const active = scope === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScope(item.key)}
                className={`relative flex-1 h-9.5 px-3 rounded-full text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'text-white' : 'text-[#565F6B] hover:text-[#111315]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={showComposer ? 'chatScopePill' : 'chatScopePillRead'}
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#111315]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {showComposer && (
        <section className="ui-card p-4">
          {user ? (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              {/* Compact identity & profile shortcut row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[12.5px] font-bold text-[#111315] truncate">
                    {myPublicProfile?.displayName || user.displayName || 'Membre'}
                  </span>
                  {isAdmin && <VerifiedBadge size="sm" />}
                </div>
                <button
                  type="button"
                  onClick={handleOpenMyProfileEdit}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-[11.5px] font-bold text-[#111315] hover:bg-[#E5E9EE] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <UserCog className="w-3.5 h-3.5" strokeWidth={2.2} />
                  <span>{myPublicProfile ? 'Mon profil' : 'Créer mon profil'}</span>
                </button>
              </div>

              {/* Reply preview banner */}
              <AnimatePresence>
                {replyTo && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="flex items-start justify-between gap-2 px-3 py-2 rounded-xl bg-[#EBF4FF] border border-[#1D9BF0]/25"
                  >
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-bold text-[#1D9BF0] flex items-center gap-1">
                        <CornerUpLeft className="w-3.5 h-3.5 shrink-0" strokeWidth={2.4} />
                        <span className="truncate">
                          En réponse à {replyTo.authorHandle}
                        </span>
                      </p>
                      <p className="text-[12px] font-bold text-[#2A2F35] truncate mt-0.5">
                        {replyTo.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyTo(null)}
                      aria-label="Annuler la réponse"
                      className="w-6.5 h-6.5 rounded-full flex items-center justify-center text-[#565F6B] hover:bg-white/70 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={handleOpenMyProfileEdit}
                  aria-label="Ouvrir mon profil"
                  className="w-10 h-10 rounded-full overflow-hidden border border-[#E5E9EE] bg-[#111315] text-white flex items-center justify-center shrink-0 text-sm font-bold cursor-pointer"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Profil'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    (user.displayName || user.email || 'M').slice(0, 1).toUpperCase()
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <textarea
                    ref={textareaRef}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value.slice(0, CHAT_TEXT_MAX_LENGTH))}
                    placeholder={
                      replyTo
                        ? `Répondre à ${replyTo.authorName}...`
                        : 'Partagez une idée, un avis ou une question...'
                    }
                    rows={2}
                    maxLength={CHAT_TEXT_MAX_LENGTH}
                    aria-label="Votre message dans le chat en direct"
                    className="w-full resize-none bg-[#F4F6F8] border border-[#E5E9EE] rounded-2xl px-3.5 py-2.5 text-[14.5px] font-bold text-[#111315] placeholder:text-[#7C8591] focus:outline-none focus:border-[#111315] transition-colors leading-snug"
                  />
                  {errorMsg && (
                    <p className="mt-1.5 text-xs font-bold text-[#991B1B]" role="alert">
                      {errorMsg}
                    </p>
                  )}
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="text-[12px] font-bold text-[#565F6B] tabular-nums">
                      {draft.length}/{CHAT_TEXT_MAX_LENGTH}
                    </span>
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.95 }}
                      disabled={sending || !draft.trim()}
                      className="inline-flex items-center gap-1.5 h-9.5 px-4 rounded-full bg-[#111315] text-white text-[13px] font-bold hover:bg-[#272A2E] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Send className="w-4 h-4" strokeWidth={2.2} />
                      <span>
                        {sending ? 'Envoi...' : replyTo ? 'Répondre' : 'Publier'}
                      </span>
                    </motion.button>
                  </div>
                </div>
              </div>
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5 text-[#111315]" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <p className="text-[15px] font-bold text-[#111315] leading-tight">
                    Chat en direct
                  </p>
                  <p className="text-[12.5px] font-bold text-[#565F6B] mt-0.5">
                    Connectez-vous avec Google pour créer votre profil, publier, répondre et suivre des membres.
                  </p>
                </div>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => void onSignIn()}
                className="inline-flex items-center justify-center gap-2 h-10 px-4.5 rounded-full bg-[#111315] text-white text-[13px] font-bold hover:bg-[#272A2E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" strokeWidth={2.2} />
                <span>Se connecter</span>
              </motion.button>
            </div>
          )}
        </section>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="ui-card p-4 animate-pulse space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#F4F6F8]" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3.5 w-32 rounded-full bg-[#F4F6F8]" />
                  <div className="h-3 w-24 rounded-full bg-[#F4F6F8]" />
                </div>
              </div>
              <div className="h-4 w-full rounded-full bg-[#F4F6F8]" />
              <div className="h-4 w-2/3 rounded-full bg-[#F4F6F8]" />
            </div>
          ))}
        </div>
      ) : visibleMessages.length === 0 ? (
        <div className="ui-card p-8 text-center space-y-2">
          <p className="font-display text-[16px] font-bold text-[#111315]">
            {scope === 'following'
              ? !user
                ? 'Connectez-vous pour voir vos abonnements'
                : followingIds.size === 0
                  ? 'Vous ne suivez encore personne'
                  : 'Aucun message récent de vos abonnements'
              : emptyTitle}
          </p>
          <p className="text-[13px] font-bold text-[#565F6B]">
            {scope === 'following'
              ? !user
                ? 'Une fois connecté, abonnez-vous aux membres qui vous intéressent.'
                : 'Touchez « Suivre » sur un membre dans Général pour retrouver ses messages ici.'
              : emptySubtitle}
          </p>
          {scope === 'following' && (
            <button
              type="button"
              onClick={() => setScope('general')}
              className="mt-2 h-9.5 px-4 rounded-full bg-[#111315] text-white text-[12.5px] font-bold cursor-pointer"
            >
              Voir le chat général
            </button>
          )}
        </div>
      ) : (
        <AnimatePresence mode="popLayout" initial={false}>
          {visibleMessages.map((msg, idx) => {
            const liked = likedIds.has(msg.id);
            const saved = savedIds.has(msg.id);
            const isFollowingAuthor = followingIds.has(msg.authorUid);
            const isOwnMessage = Boolean(user && user.uid === msg.authorUid);
            const canDelete = Boolean(user && (isOwnMessage || isAdmin));
            const isHighlighted = highlightedId === msg.id;
            const isUnreadMsg = Boolean(
              unreadSinceMs &&
                unreadCount > 0 &&
                !isOwnMessage &&
                toMillis(msg.createdAt) > unreadSinceMs,
            );
            const isPinned = Boolean(msg.isPinned);

            const openAuthor = () => {
              onOpenMemberProfile({
                userId: msg.authorUid,
                fallbackName: msg.authorName,
                fallbackHandle: msg.authorHandle,
                fallbackPhotoUrl: msg.authorPhotoUrl,
                fallbackVerified: Boolean(msg.isVerifiedAuthor),
              });
            };

            return (
              <motion.article
                id={`chat-msg-${msg.id}`}
                key={msg.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{
                  duration: 0.22,
                  delay: Math.min(idx * 0.02, 0.12),
                  ease: EDITORIAL_EASE,
                }}
                className={`ui-card p-4 transition-shadow duration-300 ${
                  isHighlighted
                    ? 'ring-2 ring-[#1D9BF0] shadow-[0_0_24px_rgba(29,155,240,0.22)]'
                    : isUnreadMsg
                      ? 'border-[#1D9BF0]/45 shadow-[0_2px_14px_rgba(29,155,240,0.1)]'
                      : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={openAuthor}
                    aria-label={`Voir le profil de ${msg.authorName}`}
                    className="w-10 h-10 rounded-full overflow-hidden border border-[#E5E9EE] bg-[#111315] text-white flex items-center justify-center shrink-0 text-sm font-bold cursor-pointer hover:ring-2 hover:ring-[#111315]/20 transition-all"
                  >
                    {msg.authorPhotoUrl ? (
                      <img
                        src={msg.authorPhotoUrl}
                        alt={msg.authorName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      msg.authorName.slice(0, 1).toUpperCase()
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={openAuthor}
                        className="text-left flex items-center flex-wrap gap-x-1.5 gap-y-0.5 leading-snug min-w-0 cursor-pointer group"
                      >
                        <span className="text-[14.5px] font-bold text-[#111315] group-hover:underline truncate">
                          {msg.authorName}
                        </span>
                        {msg.isVerifiedAuthor && <VerifiedBadge size="sm" />}
                        <span className="text-[12.5px] font-bold text-[#565F6B] truncate">
                          {msg.authorHandle}
                        </span>
                        <span className="text-[12px] font-bold text-[#7C8591]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[12px] font-bold text-[#565F6B] whitespace-nowrap">
                          {formatRelativeTimeFr(msg.createdAt)}
                        </span>
                        {isPinned && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#1D9BF0]/12 text-[#1D9BF0] text-[10.5px] font-bold">
                            <Pin className="w-2.5 h-2.5" strokeWidth={2.6} />
                            Épinglé
                          </span>
                        )}
                        {isUnreadMsg && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#1D9BF0] text-white text-[10px] font-bold">
                            Nouveau
                          </span>
                        )}
                      </button>

                      {!isOwnMessage && (
                        <button
                          type="button"
                          onClick={() => void handleQuickFollow(msg)}
                          disabled={busyId === `follow-${msg.authorUid}`}
                          className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            isFollowingAuthor
                              ? 'bg-[#F4F6F8] text-[#111315] border border-[#E5E9EE] hover:bg-rose-50 hover:text-rose-600'
                              : 'bg-[#111315] text-white hover:bg-[#272A2E]'
                          }`}
                        >
                          {isFollowingAuthor ? (
                            <>
                              <UserCheck className="w-3 h-3" strokeWidth={2.5} />
                              <span>Abonné</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-3 h-3" strokeWidth={2.5} />
                              <span>Suivre</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Optional quoted reply reference */}
                    {msg.replyToId && (
                      <button
                        type="button"
                        onClick={() => handleJumpToMessage(msg.replyToId!)}
                        className="mt-2 w-full text-left px-3 py-1.5 rounded-xl bg-[#F4F6F8] border-l-3 border-[#1D9BF0] hover:bg-[#EBF4FF] transition-colors cursor-pointer"
                      >
                        <p className="text-[11.5px] font-bold text-[#1D9BF0] flex items-center gap-1 truncate">
                          <CornerUpLeft className="w-3 h-3 shrink-0" strokeWidth={2.4} />
                          <span className="truncate">
                            Réponse à {msg.replyToAuthorHandle || msg.replyToAuthorName || 'un message'}
                          </span>
                        </p>
                        {msg.replyToText && (
                          <p className="text-[12px] font-bold text-[#565F6B] truncate mt-0.5">
                            {msg.replyToText}
                          </p>
                        )}
                      </button>
                    )}

                    <p className="mt-1.5 text-[14.5px] font-bold text-[#1B1F24] leading-[1.45] whitespace-pre-wrap break-words">
                      {msg.text}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-[#F0F2F5] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5 sm:gap-1.5 flex-wrap">
                        {showComposer && (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            onClick={() => handleStartReply(msg)}
                            aria-label={`Répondre à ${msg.authorName}`}
                            className="inline-flex items-center gap-1 h-8.5 px-2.5 rounded-full text-[12px] font-bold text-[#565F6B] hover:bg-[#EBF4FF] hover:text-[#1D9BF0] transition-colors cursor-pointer"
                          >
                            <CornerUpLeft className="w-3.5 h-3.5" strokeWidth={2.3} />
                            <span className="hidden sm:inline">Répondre</span>
                          </motion.button>
                        )}

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.88 }}
                          onClick={() => void handleToggleLike(msg)}
                          aria-label={liked ? 'Retirer le like' : 'Liker ce message'}
                          aria-pressed={liked}
                          className={`inline-flex items-center gap-1.5 h-8.5 px-2.5 rounded-full text-[12.5px] font-bold transition-colors cursor-pointer ${
                            liked
                              ? 'bg-rose-50 text-rose-600'
                              : 'text-[#565F6B] hover:bg-[#F4F6F8] hover:text-[#111315]'
                          }`}
                        >
                          <Heart
                            className="w-4 h-4"
                            strokeWidth={2.3}
                            fill={liked ? 'currentColor' : 'none'}
                          />
                          <span className="tabular-nums">{Math.max(0, msg.likesCount || 0)}</span>
                        </motion.button>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.88 }}
                          onClick={() => void handleToggleSave(msg)}
                          aria-label={saved ? 'Retirer des enregistrés' : 'Enregistrer ce message'}
                          aria-pressed={saved}
                          className={`inline-flex items-center gap-1.5 h-8.5 px-2.5 rounded-full text-[12px] font-bold transition-colors cursor-pointer ${
                            saved
                              ? 'bg-[#111315] text-white'
                              : 'text-[#565F6B] hover:bg-[#F4F6F8] hover:text-[#111315]'
                          }`}
                        >
                          <Bookmark
                            className="w-4 h-4"
                            strokeWidth={2.3}
                            fill={saved ? 'currentColor' : 'none'}
                          />
                          <span className="hidden sm:inline">
                            {saved ? 'Enregistré' : 'Enregistrer'}
                          </span>
                        </motion.button>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.88 }}
                          onClick={() => void handleCopy(msg.text)}
                          aria-label="Copier le message"
                          className="inline-flex items-center justify-center w-8.5 h-8.5 rounded-full text-[#565F6B] hover:bg-[#F4F6F8] hover:text-[#111315] transition-colors cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" strokeWidth={2.2} />
                        </motion.button>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {isAdmin && (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            disabled={busyId === `pin-${msg.id}`}
                            onClick={() => void handleTogglePin(msg)}
                            title={isPinned ? 'Désépingler ce message' : 'Épingler en haut du chat'}
                            aria-label={isPinned ? 'Désépingler ce message' : 'Épingler ce message'}
                            aria-pressed={isPinned}
                            className={`inline-flex items-center justify-center w-8.5 h-8.5 rounded-full transition-colors cursor-pointer shrink-0 disabled:opacity-45 ${
                              isPinned
                                ? 'bg-[#1D9BF0]/15 text-[#1D9BF0] hover:bg-[#1D9BF0]/25'
                                : 'text-[#7C8591] hover:bg-[#EBF4FF] hover:text-[#1D9BF0]'
                            }`}
                          >
                            {isPinned ? (
                              <PinOff className="w-4 h-4" strokeWidth={2.3} />
                            ) : (
                              <Pin className="w-4 h-4" strokeWidth={2.3} />
                            )}
                          </motion.button>
                        )}
                        {canDelete && (
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.88 }}
                            onClick={() => void handleDelete(msg)}
                            aria-label="Supprimer ce message"
                            className="inline-flex items-center justify-center w-8.5 h-8.5 rounded-full text-[#7C8591] hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" strokeWidth={2.2} />
                          </motion.button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      )}

      {onOpenFullChat && scope === 'general' && (hasMore || messages.length >= CHAT_PREVIEW_LIMIT) && (
        <div className="pt-1">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onOpenFullChat}
            className="w-full h-11 rounded-full bg-[#111315] text-white text-[13.5px] font-bold hover:bg-[#272A2E] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Voir tout le chat en direct</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
          </motion.button>
        </div>
      )}
    </div>
  );
}
