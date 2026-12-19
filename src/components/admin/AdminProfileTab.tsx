import { useState, type FormEvent } from 'react';
import { saveSiteProfile } from '../../services/portfolioService';
import type { SiteProfile } from '../../types';

interface AdminProfileTabProps {
  initialProfile: SiteProfile;
  adminUid: string;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminProfileTab({
  initialProfile,
  adminUid,
  onChanged,
  onNotify,
}: AdminProfileTabProps) {
  const [form, setForm] = useState<SiteProfile>(() => ({
    ...initialProfile,
    metrics:
      initialProfile.metrics.length >= 4
        ? initialProfile.metrics.slice(0, 4)
        : [
            ...initialProfile.metrics,
            ...Array.from({ length: 4 - initialProfile.metrics.length }, () => ({
              value: '',
              label: '',
            })),
          ],
  }));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleMetricChange = (index: number, field: 'value' | 'label', val: string) => {
    const next = [...form.metrics];
    next[index] = { ...next[index], [field]: val };
    setForm({ ...form, metrics: next });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      await saveSiteProfile(form, adminUid);
      onNotify('Profil éditorial sauvegardé en ligne.');
      await onChanged();
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Impossible de sauvegarder le profil.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div>
        <h2 className="font-display font-bold text-2xl font-medium text-[#111315]">
          Profil & textes du site
        </h2>
        <p className="text-sm text-[#7C8591] mt-1">
          Personnalisez votre identité, votre présentation, votre newsletter et votre mention d’affiliation.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#111315]">Nom de marque (barre haute) *</span>
          <input
            type="text"
            required
            maxLength={80}
            value={form.brandName}
            onChange={(e) => setForm({ ...form, brandName: e.target.value })}
            className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#111315]">Votre nom complet *</span>
          <input
            type="text"
            required
            maxLength={80}
            value={form.creatorName}
            onChange={(e) => setForm({ ...form, creatorName: e.target.value })}
            className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
          />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-[#111315]">Ligne de positionnement (au-dessus du titre) *</span>
        <input
          type="text"
          required
          maxLength={120}
          value={form.roleHeadline}
          onChange={(e) => setForm({ ...form, roleHeadline: e.target.value })}
          className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-[#111315]">Titre principal (Hero) *</span>
        <input
          type="text"
          required
          maxLength={140}
          value={form.heroTitle}
          onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
          className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-[#111315]">Accroche Hero *</span>
        <textarea
          required
          rows={3}
          maxLength={420}
          value={form.heroLead}
          onChange={(e) => setForm({ ...form, heroLead: e.target.value })}
          className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-[#111315]">Biographie détaillée (section À propos) *</span>
        <textarea
          required
          rows={5}
          maxLength={1500}
          value={form.bioExtended}
          onChange={(e) => setForm({ ...form, bioExtended: e.target.value })}
          className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
        />
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#111315]">Bouton principal *</span>
          <input
            type="text"
            required
            maxLength={40}
            value={form.primaryCtaLabel}
            onChange={(e) => setForm({ ...form, primaryCtaLabel: e.target.value })}
            className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#111315]">Localisation</span>
          <input
            type="text"
            maxLength={80}
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#111315]">Email public (optionnel)</span>
          <input
            type="email"
            maxLength={160}
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
          />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-[#111315]">Image Hero (URL https:// ou asset local)</span>
        <input
          type="text"
          maxLength={600}
          value={form.heroImageUrl}
          onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
          className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-xs font-mono focus:outline-none focus:border-[#111315]"
        />
      </label>

      <div className="pt-4 border-t border-[#E5E9EE] space-y-4">
        <p className="text-xs font-mono text-[#7C8591]">Repères chiffrés (4 maximum)</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {form.metrics.slice(0, 4).map((m, idx) => (
            <div key={idx} className="grid grid-cols-5 gap-2">
              <input
                type="text"
                maxLength={24}
                value={m.value}
                onChange={(e) => handleMetricChange(idx, 'value', e.target.value)}
                placeholder="Ex : 18"
                className="col-span-2 px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm font-mono focus:outline-none focus:border-[#111315]"
              />
              <input
                type="text"
                maxLength={40}
                value={m.label}
                onChange={(e) => handleMetricChange(idx, 'label', e.target.value)}
                placeholder="Libellé"
                className="col-span-3 px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="pt-4 border-t border-[#E5E9EE] space-y-4">
        <p className="text-xs font-mono text-[#7C8591]">Newsletter & transparence</p>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#111315]">Titre newsletter *</span>
          <input
            type="text"
            required
            maxLength={120}
            value={form.newsletterTitle}
            onChange={(e) => setForm({ ...form, newsletterTitle: e.target.value })}
            className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#111315]">Description newsletter *</span>
          <textarea
            required
            rows={2}
            maxLength={320}
            value={form.newsletterSubtitle}
            onChange={(e) => setForm({ ...form, newsletterSubtitle: e.target.value })}
            className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#111315]">Mention de transparence affiliation *</span>
          <textarea
            required
            rows={2}
            maxLength={360}
            value={form.affiliationDisclosure}
            onChange={(e) => setForm({ ...form, affiliationDisclosure: e.target.value })}
            className="w-full px-3.5 py-2 bg-[#F4F6F8] border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
          />
        </label>
      </div>

      {errorMsg && (
        <p className="text-xs text-[#991B1B]" role="alert">
          {errorMsg}
        </p>
      )}

      <div className="pt-2">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 bg-[#111315] text-white text-xs font-semibold rounded-full hover:bg-[#272A2E] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {saving ? 'Sauvegarde...' : 'Sauvegarder le profil'}
        </button>
      </div>
    </form>
  );
}
