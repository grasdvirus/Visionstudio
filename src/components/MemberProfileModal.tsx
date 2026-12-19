import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import {
  Briefcase,
  Globe,
  LogIn,
  MapPin,
  Pencil,
  Plus,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { PublicProfile } from '../types';
import {
  buildDefaultHandle,
  PROFILE_LIMITS,
  saveMyPublicProfile,
  subscribePublicProfile,
  SUGGESTED_DOMAINS,
  toggleFollowMember,
} from '../services/profileService';
import { isVerifiedAdminEmail } from '../lib/firebase';
import { VerifiedBadge } from './VerifiedBadge';
import { EDITORIAL_EASE } from './MotionPrimitives';

export interface MemberModalTarget {
  userId: string;
  fallbackName: string;
  fallbackHandle: string;
  fallbackPhotoUrl: string;
  fallbackVerified?: boolean;
  startInEdit?: boolean;
}

interface MemberProfileModalProps {
  target: MemberModalTarget | null;
  currentUser: User | null;
  followingIds: Set<string>;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function MemberProfileModal({
  target,
  currentUser,
  followingIds,
  onClose,
  onSignIn,
  onNotify,
}: MemberProfileModalProps) {
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit form fields
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [headline, setHeadline] = useState('');
  const [domain, setDomain] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');

  const isOwnProfile = Boolean(target && currentUser && target.userId === currentUser.uid);
  const isFollowing = Boolean(target && followingIds.has(target.userId));

  useEffect(() => {
    if (!target) return;
    setLoading(true);
    setErrorMsg(null);
    setIsEditing(Boolean(target.startInEdit && currentUser?.uid === target.userId));

    const unsub = subscribePublicProfile(target.userId, (data) => {
      setProfile(data);
      setLoading(false);
    });
    return unsub;
  }, [target, currentUser?.uid]);

  useEffect(() => {
    if (!target || !isEditing) return;
    setDisplayName(
      profile?.displayName ||
        (isOwnProfile ? currentUser?.displayName || '' : '') ||
        target.fallbackName,
    );
    setHandle(
      profile?.handle ||
        (isOwnProfile && currentUser ? buildDefaultHandle(currentUser) : '') ||
        target.fallbackHandle,
    );
    setHeadline(profile?.headline || '');
    setDomain(profile?.domain || '');
    setSkills(profile?.skills || []);
    setSkillInput('');
    setBio(profile?.bio || '');
    setLocation(profile?.location || '');
    setWebsiteUrl(profile?.websiteUrl || '');
  }, [target, isEditing, profile, isOwnProfile, currentUser]);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [target, onClose]);

  const handleAddSkill = () => {
    const cleaned = skillInput.trim().slice(0, PROFILE_LIMITS.skill);
    if (!cleaned) return;
    if (skills.length >= PROFILE_LIMITS.skillsCount) {
      onNotify(`Maximum ${PROFILE_LIMITS.skillsCount} compétences.`);
      return;
    }
    if (!skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setSkills((prev) => [...prev, cleaned]);
    }
    setSkillInput('');
  };

  const handleRemoveSkill = (skill: string) => {
    setSkills((prev) => prev.filter((item) => item !== skill));
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setErrorMsg(null);
    setSaving(true);
    try {
      await saveMyPublicProfile(currentUser, {
        displayName,
        handle,
        headline,
        domain,
        skills,
        bio,
        location,
        websiteUrl,
      });
      setIsEditing(false);
      onNotify('Profil enregistré avec succès.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Impossible d’enregistrer votre profil.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFollow = async () => {
    if (!target) return;
    if (!currentUser) {
      await onSignIn();
      return;
    }
    if (!currentUser.emailVerified) {
      onNotify('Votre compte Google doit être vérifié.');
      return;
    }
    if (followBusy) return;
    setFollowBusy(true);
    try {
      await toggleFollowMember(currentUser, target.userId, isFollowing);
      onNotify(
        isFollowing
          ? `Désabonné de ${shownName}.`
          : `Vous suivez désormais ${shownName}.`,
      );
    } catch {
      onNotify('Action impossible pour le moment.');
    } finally {
      setFollowBusy(false);
    }
  };

  const shownName = profile?.displayName || target?.fallbackName || 'Membre';
  const shownHandle = profile?.handle || target?.fallbackHandle || '@membre';
  const shownPhoto = profile?.photoUrl || target?.fallbackPhotoUrl || '';
  const shownVerified = Boolean(
    profile?.isVerified ||
      target?.fallbackVerified ||
      (isOwnProfile && isVerifiedAdminEmail(currentUser)),
  );
  const shownFollowers = Math.max(0, profile?.followersCount || 0);
  const shownFollowing = isOwnProfile
    ? followingIds.size
    : Math.max(0, profile?.followingCount || 0);

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          key="member-profile-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: EDITORIAL_EASE }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={isEditing ? 'Modifier mon profil' : `Profil de ${shownName}`}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#111315]/45 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-[520px] max-h-[92vh] overflow-y-auto bg-white rounded-t-[26px] sm:rounded-[26px] border border-[#E5E9EE] shadow-2xl p-5"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#EAEEF2]">
              <h2 className="font-display text-[17px] font-bold text-[#111315] truncate">
                {isEditing ? 'Configurer mon profil' : 'Profil membre'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer la fenêtre de profil"
                className="w-9 h-9 rounded-full bg-[#F4F6F8] flex items-center justify-center text-[#111315] hover:bg-[#E5E9EE] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4.5 h-4.5" strokeWidth={2.4} />
              </button>
            </div>

            {isEditing ? (
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-bold text-[#565F6B] mb-1">
                      Nom affiché *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={PROFILE_LIMITS.displayName}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Votre nom"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-[13.5px] font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#565F6B] mb-1">
                      Pseudo (@)
                    </label>
                    <input
                      type="text"
                      maxLength={PROFILE_LIMITS.handle}
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="@votre_pseudo"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-[13.5px] font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#565F6B] mb-1">
                    Rôle / Titre
                  </label>
                  <input
                    type="text"
                    maxLength={PROFILE_LIMITS.headline}
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Ex: Développeur Full-Stack, Designer UI..."
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-[13.5px] font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#565F6B] mb-1">
                    Domaine principal
                  </label>
                  <input
                    type="text"
                    maxLength={PROFILE_LIMITS.domain}
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="Ex: IA & Automatisation"
                    className="w-full h-10 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-[13.5px] font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {SUGGESTED_DOMAINS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setDomain(item)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                          domain === item
                            ? 'bg-[#111315] text-white'
                            : 'bg-[#F4F6F8] text-[#565F6B] hover:text-[#111315]'
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#565F6B] mb-1">
                    Compétences ({skills.length}/{PROFILE_LIMITS.skillsCount})
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={PROFILE_LIMITS.skill}
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSkill();
                        }
                      }}
                      placeholder="Ex: React, Figma, Prompt IA..."
                      className="flex-1 h-10 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-[13.5px] font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                    <button
                      type="button"
                      onClick={handleAddSkill}
                      className="h-10 px-3.5 rounded-xl bg-[#111315] text-white text-[13px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" strokeWidth={2.4} />
                      <span>Ajouter</span>
                    </button>
                  </div>
                  {skills.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {skills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EBF0F4] text-[11.5px] font-bold text-[#111315]"
                        >
                          <span>{skill}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSkill(skill)}
                            aria-label={`Retirer ${skill}`}
                            className="text-[#565F6B] hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" strokeWidth={2.5} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[12px] font-bold text-[#565F6B] mb-1">
                    Bio ({bio.length}/{PROFILE_LIMITS.bio})
                  </label>
                  <textarea
                    rows={3}
                    maxLength={PROFILE_LIMITS.bio}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Présentez-vous en quelques lignes..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-[13.5px] font-bold text-[#111315] focus:outline-none focus:border-[#111315] resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-bold text-[#565F6B] mb-1">
                      Localisation
                    </label>
                    <input
                      type="text"
                      maxLength={PROFILE_LIMITS.location}
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Ex: Paris, Abidjan, Montréal..."
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-[13.5px] font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-bold text-[#565F6B] mb-1">
                      Site web / Portfolio
                    </label>
                    <input
                      type="text"
                      maxLength={PROFILE_LIMITS.url}
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-[13.5px] font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-xs font-bold text-[#991B1B]" role="alert">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-2 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 h-10.5 rounded-full bg-[#F4F6F8] text-[#111315] text-[13.5px] font-bold hover:bg-[#E5E9EE] transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 h-10.5 rounded-full bg-[#111315] text-white text-[13.5px] font-bold hover:bg-[#272A2E] disabled:opacity-55 transition-colors cursor-pointer"
                  >
                    {saving ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-16 h-16 rounded-full overflow-hidden border border-[#E5E9EE] bg-[#111315] text-white flex items-center justify-center shrink-0 text-xl font-bold ring-3 ring-[#F4F6F8]">
                    {shownPhoto ? (
                      <img
                        src={shownPhoto}
                        alt={shownName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      shownName.slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-display text-[18px] font-bold text-[#111315] truncate">
                        {shownName}
                      </h3>
                      {shownVerified && <VerifiedBadge size="md" />}
                    </div>
                    <p className="text-[13px] font-bold text-[#565F6B] truncate">{shownHandle}</p>
                    {profile?.headline && (
                      <p className="mt-1 text-[13px] font-bold text-[#1B1F24] leading-snug">
                        {profile.headline}
                      </p>
                    )}
                  </div>
                </div>

                {/* Counters + Primary Action */}
                <div className="flex items-center justify-between gap-3 py-3 px-3.5 rounded-2xl bg-[#F4F6F8] border border-[#E5E9EE]">
                  <div className="flex items-center gap-5">
                    <div>
                      <p className="font-display text-[17px] font-bold text-[#111315] tabular-nums leading-tight">
                        {shownFollowers}
                      </p>
                      <p className="text-[11.5px] font-bold text-[#565F6B]">
                        {shownFollowers > 1 ? 'Abonnés' : 'Abonné'}
                      </p>
                    </div>
                    <div>
                      <p className="font-display text-[17px] font-bold text-[#111315] tabular-nums leading-tight">
                        {shownFollowing}
                      </p>
                      <p className="text-[11.5px] font-bold text-[#565F6B]">Abonnements</p>
                    </div>
                  </div>

                  {isOwnProfile ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setIsEditing(true)}
                      className="inline-flex items-center gap-1.5 h-9.5 px-4 rounded-full bg-[#111315] text-white text-[13px] font-bold hover:bg-[#272A2E] cursor-pointer whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={2.4} />
                      <span>{profile ? 'Modifier' : 'Compléter'}</span>
                    </motion.button>
                  ) : !currentUser ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => void onSignIn()}
                      className="inline-flex items-center gap-1.5 h-9.5 px-4 rounded-full bg-[#111315] text-white text-[13px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      <LogIn className="w-3.5 h-3.5" strokeWidth={2.4} />
                      <span>Connexion</span>
                    </motion.button>
                  ) : (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      disabled={followBusy}
                      onClick={() => void handleToggleFollow()}
                      className={`inline-flex items-center gap-1.5 h-9.5 px-4 rounded-full text-[13px] font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-55 ${
                        isFollowing
                          ? 'bg-white border border-[#CFD6DE] text-[#111315] hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200'
                          : 'bg-[#111315] text-white hover:bg-[#272A2E]'
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="w-4 h-4" strokeWidth={2.4} />
                          <span>Abonné</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-4 h-4" strokeWidth={2.4} />
                          <span>Suivre</span>
                        </>
                      )}
                    </motion.button>
                  )}
                </div>

                {loading ? (
                  <div className="space-y-2 py-2 animate-pulse">
                    <div className="h-3.5 w-3/4 rounded-full bg-[#F4F6F8]" />
                    <div className="h-3.5 w-1/2 rounded-full bg-[#F4F6F8]" />
                  </div>
                ) : profile ? (
                  <div className="space-y-3">
                    {profile.domain && (
                      <div className="flex items-center gap-2 text-[13px] font-bold text-[#111315]">
                        <Briefcase className="w-4 h-4 text-[#565F6B] shrink-0" strokeWidth={2.2} />
                        <span>{profile.domain}</span>
                      </div>
                    )}

                    {profile.bio && (
                      <p className="text-[14px] font-bold text-[#2A2F35] leading-relaxed whitespace-pre-line">
                        {profile.bio}
                      </p>
                    )}

                    {profile.skills && profile.skills.length > 0 && (
                      <div>
                        <p className="text-[12px] font-bold text-[#565F6B] mb-2">Compétences</p>
                        <div className="flex flex-wrap gap-1.5">
                          {profile.skills.map((skill) => (
                            <span
                              key={skill}
                              className="px-3 py-1 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-[12px] font-bold text-[#111315]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {(profile.location || profile.websiteUrl) && (
                      <div className="pt-2 border-t border-[#EAEEF2] space-y-1.5">
                        {profile.location && (
                          <p className="flex items-center gap-2 text-[12.5px] font-bold text-[#565F6B]">
                            <MapPin className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                            <span>{profile.location}</span>
                          </p>
                        )}
                        {profile.websiteUrl && profile.websiteUrl.startsWith('https://') && (
                          <a
                            href={profile.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 text-[12.5px] font-bold text-[#1D9BF0] hover:underline truncate"
                          >
                            <Globe className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                            <span className="truncate">
                              {profile.websiteUrl.replace(/^https:\/\//, '')}
                            </span>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#F4F6F8] border border-[#E5E9EE] p-4 text-center space-y-1.5">
                    <p className="text-[13.5px] font-bold text-[#111315]">
                      {isOwnProfile
                        ? 'Votre profil public n’est pas encore complété'
                        : 'Ce membre n’a pas encore complété sa fiche'}
                    </p>
                    <p className="text-[12px] font-bold text-[#565F6B]">
                      {isOwnProfile
                        ? 'Ajoutez votre domaine, vos compétences et votre bio pour que la communauté puisse vous suivre.'
                        : 'Vous pouvez déjà le suivre pour retrouver ses messages dans « Abonnements ».'}
                    </p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
