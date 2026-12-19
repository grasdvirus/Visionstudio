import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Search } from 'lucide-react';
import { subscribeToNewsletter } from '../services/portfolioService';
import {
  CATEGORY_SHORT_LABELS,
  type AffiliateCategory,
  type SiteProfile,
  type SocialLink,
} from '../types';
import { SocialAvatar } from './AvatarBadges';
import { EDITORIAL_EASE } from './MotionPrimitives';
import { PvlTriggerButton } from './PvlTriggerButton';

interface RightDiscoveryPanelProps {
  profile: SiteProfile;
  socialLinks: SocialLink[];
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedCategory: 'all' | AffiliateCategory;
  availableCategories: Array<{ key: 'all' | AffiliateCategory; label: string }>;
  onSelectCategory: (cat: 'all' | AffiliateCategory) => void;
  isAuthenticatedAdmin: boolean;
  onOpenAdmin: () => void;
  onNotify: (msg: string) => void;
}

export function RightDiscoveryPanel({
  profile,
  socialLinks,
  searchQuery,
  onSearchChange,
  selectedCategory,
  availableCategories,
  onSelectCategory,
  isAuthenticatedAdmin,
  onOpenAdmin,
  onNotify,
}: RightDiscoveryPanelProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await subscribeToNewsletter(email, 'portfolio_footer');
      setSubmitted(true);
      setEmail('');
      onNotify('Merci, votre inscription à la newsletter est enregistrée.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Impossible d’enregistrer votre inscription.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="space-y-3.5">
      {/* Search + Category Filter Pill Card */}
      <div className="ui-card p-3.5 space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#565F6B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            strokeWidth={2.2}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher un outil..."
            aria-label="Rechercher un outil ou un projet"
            className="w-full h-10 pl-10 pr-3.5 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-[13.5px] font-bold text-[#111315] placeholder:text-[#7C8591] focus:outline-none focus:border-[#111315] transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filtrer par catégorie">
          {availableCategories.map((opt) => {
            const active = selectedCategory === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectCategory(opt.key)}
                className={`relative px-3 py-1.5 rounded-full text-[12px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-white' : 'text-[#565F6B] hover:text-[#111315] bg-[#F4F6F8]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebarCategoryPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#111315]"
                  />
                )}
                <span className="relative z-10">
                  {opt.key === 'all' ? 'Tous' : CATEGORY_SHORT_LABELS[opt.key]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Social Links Follow List */}
      <div className="ui-card p-4">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="font-display text-[15.5px] font-bold text-[#111315]">
            Réseaux sociaux
          </h2>
          <span className="text-[12px] font-bold text-[#565F6B] tabular-nums">{socialLinks.length}</span>
        </div>

        <div className="divide-y divide-[#EAEEF2]">
          {socialLinks.map((social) => (
            <div key={social.id} className="py-2.5 first:pt-1 last:pb-1 flex items-center gap-2.5">
              <SocialAvatar platform={social.platform} avatarUrl={social.avatarUrl} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-bold text-[#111315] truncate leading-tight">
                  {social.platform}
                </p>
                <p className="text-[12px] font-bold text-[#565F6B] truncate">{social.handle}</p>
              </div>
              <motion.a
                whileTap={{ scale: 0.95 }}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full bg-[#111315] text-white text-[12px] font-bold hover:bg-[#272A2E] transition-colors whitespace-nowrap shrink-0"
              >
                Suivre
              </motion.a>
            </div>
          ))}
        </div>
      </div>

      {/* Newsletter subscription rounded card */}
      <div id="newsletter" className="ui-card p-4 scroll-mt-20">
        <h2 className="font-display text-[15.5px] font-bold text-[#111315]">
          {profile.newsletterTitle}
        </h2>
        <p className="text-[12.5px] font-bold text-[#565F6B] leading-relaxed mt-1.5">
          {profile.newsletterSubtitle}
        </p>

        <AnimatePresence mode="wait">
          {submitted ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: EDITORIAL_EASE }}
              className="mt-3 p-3 rounded-2xl bg-[#F4F6F8] border border-[#E5E9EE] flex items-center gap-2.5"
            >
              <div className="w-6.5 h-6.5 rounded-full bg-[#111315] text-white flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" strokeWidth={2.5} />
              </div>
              <p className="text-[12.5px] font-bold text-[#111315]">
                Inscription confirmée, merci !
              </p>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSubscribe}
              className="mt-3 space-y-2"
              noValidate
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="votre@email.fr"
                aria-label="Votre adresse email"
                className="w-full h-10 px-4 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-[13.5px] font-bold text-[#111315] placeholder:text-[#7C8591] focus:outline-none focus:border-[#111315] transition-colors"
              />
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-full bg-[#111315] text-white text-[13.5px] font-bold hover:bg-[#272A2E] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? 'Inscription...' : 'S’inscrire gratuitement'}
              </motion.button>
              {errorMsg && (
                <p className="text-[12px] font-bold text-[#991B1B]" role="alert">
                  {errorMsg}
                </p>
              )}
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      {/* Disclosure + PVL footer pill card */}
      <div className="ui-card p-3.5 space-y-2.5">
        <p className="text-[12px] font-bold leading-relaxed text-[#565F6B]">
          {profile.affiliationDisclosure}
        </p>
        <div className="pt-2.5 border-t border-[#EAEEF2] flex items-center justify-between gap-2">
          <span className="text-[12px] font-bold text-[#565F6B]">
            © {new Date().getFullYear()} {profile.brandName}
          </span>
          <PvlTriggerButton
            isAuthenticatedAdmin={isAuthenticatedAdmin}
            onUnlock={onOpenAdmin}
            label="PVL"
            className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-[12px] font-bold text-[#111315] hover:bg-[#111315] hover:text-white transition-colors cursor-pointer"
          />
        </div>
      </div>
    </aside>
  );
}
