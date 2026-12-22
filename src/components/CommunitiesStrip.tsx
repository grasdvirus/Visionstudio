import { useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  Plus,
  Users,
  X,
} from 'lucide-react';
import type { ChatCommunity } from '../types';
import {
  COMMUNITY_COLORS,
  createChatCommunity,
  GENERAL_COMMUNITY_ID,
  toggleJoinCommunity,
} from '../services/communityService';
import { EDITORIAL_EASE } from './MotionPrimitives';

interface CommunitiesStripProps {
  communities: ChatCommunity[];
  joinedCommunityIds: Set<string>;
  unreadCount: number;
  unreadCapped: boolean;
  user: User | null;
  onSignIn: () => Promise<void>;
  onOpenCommunityChat: (communityId: string, community?: ChatCommunity | null) => void;
  onNotify: (msg: string) => void;
}

export function CommunitiesStrip({
  communities,
  joinedCommunityIds,
  unreadCount,
  unreadCapped,
  user,
  onSignIn,
  onOpenCommunityChat,
  onNotify,
}: CommunitiesStripProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [colorHex, setColorHex] = useState<string>(COMMUNITY_COLORS[1]);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    const step = Math.max(180, Math.round(el.clientWidth * 0.65));
    el.scrollBy({
      left: direction === 'right' ? step : -step,
      behavior: 'smooth',
    });
  };

  const handleToggleJoin = async (community: ChatCommunity) => {
    if (!user) {
      await onSignIn();
      return;
    }
    if (!user.emailVerified) {
      onNotify('Votre compte Google doit être vérifié pour rejoindre.');
      return;
    }
    if (busyId === community.id) return;
    const isJoined = joinedCommunityIds.has(community.id);
    setBusyId(community.id);
    try {
      await toggleJoinCommunity(user, community.id, isJoined);
      onNotify(
        isJoined
          ? `Vous avez quitté « ${community.name} ».`
          : `Vous avez rejoint « ${community.name} » !`,
      );
    } catch {
      onNotify('Action impossible pour le moment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenCreate = async () => {
    if (!user) {
      await onSignIn();
      return;
    }
    setCreateError(null);
    setShowCreateModal(true);
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setCreateError(null);
    setCreating(true);
    try {
      const created = await createChatCommunity(user, {
        name,
        description,
        colorHex,
        avatarUrl,
      });
      setName('');
      setDescription('');
      setAvatarUrl('');
      setShowCreateModal(false);
      onNotify(`Communauté « ${created.name} » créée !`);
      onOpenCommunityChat(created.id, created);
    } catch (err) {
      setCreateError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Impossible de créer la communauté.',
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <>
      <section
        aria-label="Communautés de chat"
        className="ui-card p-3.5 sm:p-4"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-[#111315]" strokeWidth={2.3} />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-[14.5px] sm:text-[15px] font-bold text-[#111315] leading-tight truncate">
                Communautés & Chat
              </h2>
              <p className="text-[11px] font-bold text-[#565F6B] truncate">
                Rejoignez une bulle ou ouvrez le chat général
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollByAmount('left')}
              aria-label="Défiler les communautés vers la gauche"
              className="w-8 h-8 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] flex items-center justify-center text-[#111315] hover:bg-[#111315] hover:text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount('right')}
              aria-label="Défiler les communautés vers la droite"
              className="w-8 h-8 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] flex items-center justify-center text-[#111315] hover:bg-[#111315] hover:text-white transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </div>
        </div>

        <div
          ref={scrollerRef}
          className="flex items-start gap-3.5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
        >
          {/* 1. Always first: Chat général */}
          <div className="flex flex-col items-center gap-1.5 w-[74px] shrink-0 snap-start">
            <div className="relative">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => onOpenCommunityChat(GENERAL_COMMUNITY_ID, null)}
                aria-label="Ouvrir le Chat général"
                className="w-15 h-15 rounded-full p-[2.5px] bg-gradient-to-tr from-[#1D9BF0] via-[#38BDF8] to-[#111315] shadow-[0_4px_14px_rgba(29,155,240,0.28)] cursor-pointer block"
              >
                <span className="w-full h-full rounded-full bg-[#111315] text-white flex items-center justify-center">
                  <Globe className="w-6 h-6" strokeWidth={2.3} />
                </span>
              </motion.button>
              {unreadCount > 0 ? (
                <span
                  aria-label={`${unreadCount} nouveaux messages`}
                  className="absolute -top-0.5 -right-0.5 min-w-[20px] h-[20px] px-1 rounded-full bg-[#1D9BF0] text-white border-2 border-white text-[10px] font-bold flex items-center justify-center tabular-nums"
                >
                  {unreadCapped ? `${unreadCount}+` : unreadCount}
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white"
                />
              )}
            </div>
            <span className="text-[11.5px] font-bold text-[#111315] text-center leading-tight line-clamp-1 w-full">
              Chat général
            </span>
          </div>

          {/* 2. Create community circle */}
          <div className="flex flex-col items-center gap-1.5 w-[74px] shrink-0 snap-start">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => void handleOpenCreate()}
              aria-label="Créer une communauté"
              className="w-15 h-15 rounded-full border-2 border-dashed border-[#7C8591] bg-[#F4F6F8] hover:border-[#1D9BF0] hover:bg-[#EBF4FF] text-[#111315] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Plus className="w-6 h-6" strokeWidth={2.5} />
            </motion.button>
            <span className="text-[11.5px] font-bold text-[#565F6B] text-center leading-tight line-clamp-1 w-full">
              Créer
            </span>
          </div>

          {/* 3. Dynamic member/admin communities */}
          {communities.map((comm) => {
            const joined = joinedCommunityIds.has(comm.id);
            const isBusy = busyId === comm.id;
            return (
              <div
                key={comm.id}
                className="flex flex-col items-center gap-1.5 w-[74px] shrink-0 snap-start"
              >
                <div className="relative">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => onOpenCommunityChat(comm.id, comm)}
                    aria-label={`Ouvrir la communauté ${comm.name}`}
                    title={`${comm.name} — ${comm.membersCount || 0} membre(s)`}
                    className="w-15 h-15 rounded-full p-[2.5px] cursor-pointer block shadow-sm"
                    style={{
                      background: `linear-gradient(135deg, ${comm.colorHex}, #38BDF8)`,
                    }}
                  >
                    <span
                      className="w-full h-full rounded-full overflow-hidden flex items-center justify-center text-white text-base font-bold border-2 border-white"
                      style={{ backgroundColor: comm.colorHex }}
                    >
                      {comm.avatarUrl && comm.avatarUrl.startsWith('https://') ? (
                        <img
                          src={comm.avatarUrl}
                          alt={comm.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        comm.name.slice(0, 2).toUpperCase()
                      )}
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.85 }}
                    disabled={isBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleToggleJoin(comm);
                    }}
                    aria-label={joined ? `Quitter ${comm.name}` : `S’abonner à ${comm.name}`}
                    title={joined ? 'Abonné' : 'S’abonner & participer'}
                    className={`absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full border-2 border-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 ${
                      joined
                        ? 'bg-emerald-500 text-white'
                        : 'bg-[#1D9BF0] text-white hover:bg-[#111315]'
                    }`}
                  >
                    {joined ? (
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    ) : (
                      <Plus className="w-3.5 h-3.5" strokeWidth={3} />
                    )}
                  </motion.button>
                </div>

                <span className="text-[11.5px] font-bold text-[#111315] text-center leading-tight line-clamp-1 w-full">
                  {comm.name}
                </span>
                <span className="text-[10px] font-bold text-[#565F6B] -mt-1 tabular-nums">
                  {Math.max(0, comm.membersCount || 0)} mbr
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Create Community Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            key="create-community-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setShowCreateModal(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-community-title"
            className="fixed inset-0 z-50 bg-[#111315]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md ui-card p-5 sm:p-6 my-auto space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <h3
                  id="create-community-title"
                  className="font-display text-lg font-bold text-[#111315]"
                >
                  Créer une communauté
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  aria-label="Fermer"
                  className="w-8.5 h-8.5 rounded-full bg-[#F4F6F8] flex items-center justify-center text-[#111315] hover:bg-[#E5E9EE] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={2.4} />
                </button>
              </div>

              <form onSubmit={handleCreateSubmit} className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <div
                    className="w-13 h-13 rounded-full flex items-center justify-center text-white font-bold text-base shrink-0 border-2 border-white shadow-md overflow-hidden"
                    style={{ backgroundColor: colorHex }}
                  >
                    {avatarUrl.startsWith('https://') ? (
                      <img
                        src={avatarUrl}
                        alt="Aperçu"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (name.trim() || 'CO').slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <label className="block text-[12px] font-bold text-[#565F6B] mb-1">
                      Nom de la communauté *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={40}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex : Dev Web, IA Club, Gamers..."
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-[13.5px] font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#565F6B] mb-1">
                    Description courte
                  </label>
                  <textarea
                    rows={2}
                    maxLength={240}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="De quoi discute-t-on dans cet espace ?"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-[13px] font-bold text-[#111315] resize-none focus:outline-none focus:border-[#111315]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#565F6B] mb-1.5">
                    Couleur de la bulle
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {COMMUNITY_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setColorHex(hex)}
                        aria-label={`Choisir la couleur ${hex}`}
                        className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                          colorHex === hex ? 'scale-110 ring-2 ring-offset-2 ring-[#1D9BF0]' : ''
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#565F6B] mb-1">
                    Image de profil (URL https:// optionnelle)
                  </label>
                  <input
                    type="url"
                    maxLength={600}
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-[13px] font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
                  />
                </div>

                {createError && (
                  <p className="text-[12px] font-bold text-[#991B1B]" role="alert">
                    {createError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="h-10 px-4 rounded-full bg-[#F4F6F8] text-[13px] font-bold text-[#111315] hover:bg-[#E5E9EE] cursor-pointer"
                  >
                    Annuler
                  </button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.96 }}
                    disabled={creating || name.trim().length < 2}
                    className="h-10 px-5 rounded-full bg-[#111315] text-white text-[13px] font-bold hover:bg-[#272A2E] disabled:opacity-50 cursor-pointer"
                  >
                    {creating ? 'Création...' : 'Créer & ouvrir'}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
