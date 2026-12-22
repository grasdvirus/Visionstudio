import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import { Check, ArrowLeft, Bookmark, Clock, Globe, LogIn, LogOut, Plus, Trash2, UserCog } from 'lucide-react';
import type { ChatCommunity, ChatMessage, PublicProfile, SavedMessage } from '../types';
import {
  CHAT_RETENTION_DAYS,
  formatRelativeTimeFr,
  removeSavedMessage,
  subscribeChatFullPage,
} from '../services/chatService';
import { GENERAL_COMMUNITY_ID, toggleJoinCommunity } from '../services/communityService';
import { isVerifiedAdminEmail } from '../lib/firebase';
import { LiveChatFeed } from './LiveChatSection';
import { VerifiedBadge } from './VerifiedBadge';
import type { MemberModalTarget } from './MemberProfileModal';

interface ChatFullPageProps {
  user: User | null;
  myPublicProfile: PublicProfile | null;
  activeCommunityId: string;
  communities: ChatCommunity[];
  joinedCommunityIds: Set<string>;
  onSelectCommunity: (communityId: string) => void;
  pinnedMessages: ChatMessage[];
  unreadCount: number;
  unreadCapped: boolean;
  unreadSinceMs: number | null;
  onMarkAllRead: () => void;
  likedIds: Set<string>;
  savedMessages: SavedMessage[];
  savedIds: Set<string>;
  followingIds: Set<string>;
  initialTab?: 'recent' | 'saved';
  onBack: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenMemberProfile: (target: MemberModalTarget) => void;
  onNotify: (msg: string) => void;
}

export function ChatFullPage({
  user,
  myPublicProfile,
  activeCommunityId,
  communities,
  joinedCommunityIds,
  onSelectCommunity,
  pinnedMessages,
  unreadCount,
  unreadCapped,
  unreadSinceMs,
  onMarkAllRead,
  likedIds,
  savedMessages,
  savedIds,
  followingIds,
  initialTab = 'recent',
  onBack,
  onSignIn,
  onSignOut,
  onOpenMemberProfile,
  onNotify,
}: ChatFullPageProps) {
  const [subTab, setSubTab] = useState<'recent' | 'saved'>(initialTab);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  const isGeneral = !activeCommunityId || activeCommunityId === GENERAL_COMMUNITY_ID;
  const activeCommunity = isGeneral
    ? null
    : communities.find((c) => c.id === activeCommunityId) || null;
  const isJoined = activeCommunity ? joinedCommunityIds.has(activeCommunity.id) : false;

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeChatFullPage(
      (items) => {
        setMessages(items);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
      activeCommunityId || GENERAL_COMMUNITY_ID,
    );
    return unsub;
  }, [activeCommunityId]);

  const handleToggleJoinActive = async () => {
    if (!activeCommunity) return;
    if (!user) {
      await onSignIn();
      return;
    }
    if (joining) return;
    setJoining(true);
    try {
      await toggleJoinCommunity(user, activeCommunity.id, isJoined);
      onNotify(
        isJoined
          ? `Vous avez quitté « ${activeCommunity.name} ».`
          : `Vous avez rejoint « ${activeCommunity.name} » !`,
      );
    } catch {
      onNotify('Action impossible.');
    } finally {
      setJoining(false);
    }
  };

  const handleUnsave = async (messageId: string) => {
    if (!user) return;
    try {
      await removeSavedMessage(user, messageId);
      onNotify('Retiré des enregistrés.');
    } catch {
      onNotify('Action impossible.');
    }
  };

  const handleOpenMyProfile = () => {
    if (!user) return;
    onOpenMemberProfile({
      userId: user.uid,
      fallbackName: myPublicProfile?.displayName || user.displayName || 'Membre',
      fallbackHandle: myPublicProfile?.handle || '@membre',
      fallbackPhotoUrl: myPublicProfile?.photoUrl || user.photoURL || '',
      fallbackVerified: isVerifiedAdminEmail(user),
      startInEdit: true,
    });
  };

  return (
    <div className="min-h-screen pb-24">
      <header className="sticky top-0 z-40 px-2.5 sm:px-3.5 lg:px-4 pt-2.5 pb-2">
        <div className="w-full max-w-[920px] mx-auto flex items-center justify-between gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={onBack}
            className="h-10.5 px-4 rounded-full bg-white/95 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.05)] inline-flex items-center gap-2 text-[13.5px] font-bold text-[#111315] hover:bg-[#F4F6F8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={2.4} />
            <span>Retour</span>
          </motion.button>

          <div className="h-10.5 px-4 rounded-full bg-white/95 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.05)] flex items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full animate-pulse shrink-0"
              style={{ backgroundColor: activeCommunity?.colorHex || '#10B981' }}
            />
            <span className="font-display text-[14px] sm:text-[15px] font-bold text-[#111315] truncate">
              {activeCommunity ? activeCommunity.name : 'Chat général'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {user && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={handleOpenMyProfile}
                aria-label="Mon profil"
                title="Mon profil"
                className="w-10.5 h-10.5 rounded-full bg-white/95 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.05)] flex items-center justify-center text-[#111315] hover:bg-[#F4F6F8] transition-colors cursor-pointer shrink-0"
              >
                <UserCog className="w-4.5 h-4.5" strokeWidth={2.2} />
              </motion.button>
            )}

            {user ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => void onSignOut()}
                aria-label="Se déconnecter"
                title="Se déconnecter"
                className="h-10.5 px-3.5 rounded-full bg-white/95 backdrop-blur-md border border-[#E5E9EE] shadow-[0_2px_10px_rgba(17,19,21,0.05)] inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#111315] hover:bg-[#F4F6F8] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-4 h-4" strokeWidth={2.2} />
                <span className="hidden sm:inline">Déconnexion</span>
              </motion.button>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => void onSignIn()}
                className="h-10.5 px-4 rounded-full bg-[#111315] text-white inline-flex items-center gap-1.5 text-[12.5px] font-bold hover:bg-[#272A2E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" strokeWidth={2.2} />
                <span className="hidden sm:inline">Connexion</span>
              </motion.button>
            )}
          </div>
        </div>
      </header>

      <main className="w-full max-w-[920px] mx-auto px-2.5 sm:px-3.5 lg:px-4 pt-2 space-y-3.5">
        {/* Quick channel switcher strip */}
        <div className="ui-card p-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onSelectCommunity(GENERAL_COMMUNITY_ID)}
            className={`inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-full text-[12px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isGeneral
                ? 'bg-[#111315] text-white'
                : 'bg-[#F4F6F8] text-[#565F6B] hover:text-[#111315]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" strokeWidth={2.3} />
            <span>Chat général</span>
          </button>
          {communities.map((comm) => {
            const active = activeCommunityId === comm.id;
            return (
              <button
                key={comm.id}
                type="button"
                onClick={() => onSelectCommunity(comm.id)}
                className={`inline-flex items-center gap-1.5 h-8.5 px-3.5 rounded-full text-[12px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-white'
                    : 'bg-[#F4F6F8] text-[#111315] hover:bg-[#E5E9EE]'
                }`}
                style={active ? { backgroundColor: comm.colorHex } : undefined}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? '#FFFFFF' : comm.colorHex }}
                />
                <span>{comm.name}</span>
              </button>
            );
          })}
        </div>

        {/* Active community banner */}
        {activeCommunity && (
          <div className="ui-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-full overflow-hidden flex items-center justify-center text-white font-bold text-sm shrink-0"
                style={{ backgroundColor: activeCommunity.colorHex }}
              >
                {activeCommunity.avatarUrl && activeCommunity.avatarUrl.startsWith('https://') ? (
                  <img
                    src={activeCommunity.avatarUrl}
                    alt={activeCommunity.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  activeCommunity.name.slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-[15.5px] font-bold text-[#111315] truncate">
                  {activeCommunity.name}
                </h2>
                <p className="text-[12px] font-bold text-[#565F6B] line-clamp-2">
                  {activeCommunity.description || `${Math.max(0, activeCommunity.membersCount || 0)} membre(s)`}
                </p>
              </div>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              disabled={joining}
              onClick={() => void handleToggleJoinActive()}
              className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-[12.5px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 ${
                isJoined
                  ? 'bg-[#F4F6F8] border border-[#E5E9EE] text-[#111315] hover:bg-rose-50 hover:text-rose-600'
                  : 'bg-[#1D9BF0] text-white hover:opacity-90'
              }`}
            >
              {isJoined ? (
                <>
                  <Check className="w-4 h-4" strokeWidth={2.5} />
                  <span>Abonné</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" strokeWidth={2.5} />
                  <span>S’abonner</span>
                </>
              )}
            </motion.button>
          </div>
        )}

        <div className="ui-card p-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('recent')}
            className={`relative flex-1 h-10 rounded-full text-[13.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'recent' ? 'text-white' : 'text-[#565F6B] hover:text-[#111315]'
            }`}
          >
            {subTab === 'recent' && (
              <motion.span
                layoutId="fullChatTab"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-full bg-[#111315]"
              />
            )}
            <span className="relative z-10">Messages ({messages.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('saved')}
            className={`relative flex-1 h-10 rounded-full text-[13.5px] font-bold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
              subTab === 'saved' ? 'text-white' : 'text-[#565F6B] hover:text-[#111315]'
            }`}
          >
            {subTab === 'saved' && (
              <motion.span
                layoutId="fullChatTab"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-full bg-[#111315]"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <Bookmark className="w-4 h-4" strokeWidth={2.2} />
              <span>Enregistrés ({savedMessages.length})</span>
            </span>
          </button>
        </div>

        {subTab === 'recent' ? (
          <>
            <div className="ui-card-soft px-4 py-2.5 flex items-center gap-2 text-[12.5px] font-bold text-[#565F6B]">
              <Clock className="w-4 h-4 shrink-0" strokeWidth={2.2} />
              <span>
                Les messages de plus de {CHAT_RETENTION_DAYS} jours sont automatiquement masqués de cette page.
              </span>
            </div>

            <LiveChatFeed
              messages={messages}
              communityId={activeCommunityId || GENERAL_COMMUNITY_ID}
              pinnedMessages={pinnedMessages}
              unreadCount={isGeneral ? unreadCount : 0}
              unreadCapped={isGeneral ? unreadCapped : false}
              unreadSinceMs={isGeneral ? unreadSinceMs : null}
              onMarkAllRead={isGeneral ? onMarkAllRead : undefined}
              loading={loading}
              user={user}
              myPublicProfile={myPublicProfile}
              likedIds={likedIds}
              savedIds={savedIds}
              followingIds={followingIds}
              onSignIn={onSignIn}
              onOpenMemberProfile={onOpenMemberProfile}
              onNotify={onNotify}
              showComposer
              showScopeBar={isGeneral}
              emptyTitle={
                activeCommunity
                  ? `Aucun message dans ${activeCommunity.name}`
                  : 'Aucun message pour l’instant'
              }
              emptySubtitle={
                activeCommunity
                  ? 'Lancez la première discussion de cette communauté !'
                  : 'Soyez le premier à lancer la discussion en direct.'
              }
            />
          </>
        ) : !user ? (
          <div className="ui-card p-8 text-center space-y-3">
            <p className="font-display text-[17px] font-bold text-[#111315]">
              Connectez-vous pour voir vos enregistrés
            </p>
            <p className="text-[13.5px] font-bold text-[#565F6B]">
              Les messages que vous enregistrez sont liés à votre compte Google.
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => void onSignIn()}
              className="mt-2 inline-flex items-center gap-2 h-10.5 px-5 rounded-full bg-[#111315] text-white text-[13.5px] font-bold cursor-pointer"
            >
              <LogIn className="w-4 h-4" strokeWidth={2.2} />
              <span>Se connecter avec Google</span>
            </motion.button>
          </div>
        ) : savedMessages.length === 0 ? (
          <div className="ui-card p-8 text-center">
            <p className="font-display text-[16px] font-bold text-[#111315]">
              Aucun message enregistré
            </p>
            <p className="text-[13.5px] font-bold text-[#565F6B] mt-1">
              Touchez l’icône marque-page sur une publication pour la garder ici.
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {savedMessages.map((item) => (
              <article key={item.id} className="ui-card p-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-[#E5E9EE] bg-[#111315] text-white flex items-center justify-center shrink-0 text-sm font-bold">
                    {item.authorPhotoUrl ? (
                      <img
                        src={item.authorPhotoUrl}
                        alt={item.authorName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      item.authorName.slice(0, 1).toUpperCase()
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 leading-snug">
                      <span className="text-[14.5px] font-bold text-[#111315] truncate">
                        {item.authorName}
                      </span>
                      {item.isVerifiedAuthor && <VerifiedBadge size="sm" />}
                      <span className="text-[12.5px] font-bold text-[#565F6B] truncate">
                        {item.authorHandle}
                      </span>
                      <span className="text-[12px] font-bold text-[#7C8591]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[12.5px] font-bold text-[#565F6B] whitespace-nowrap">
                        {formatRelativeTimeFr(item.messageCreatedAtMs)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[14.5px] font-bold text-[#1B1F24] leading-[1.45] whitespace-pre-wrap break-words">
                      {item.text}
                    </p>
                    <div className="mt-3 pt-2.5 border-t border-[#F0F2F5] flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-[#565F6B]">
                        Enregistré {formatRelativeTimeFr(item.savedAt)}
                      </span>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => void handleUnsave(item.messageId)}
                        className="inline-flex items-center gap-1.5 h-8.5 px-3 rounded-full bg-[#F4F6F8] text-[12px] font-bold text-[#111315] hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                        <span>Retirer</span>
                      </motion.button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
