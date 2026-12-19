import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  createSocialLink,
  deleteSocialLink,
  updateSocialLink,
} from '../../services/portfolioService';
import type { SocialLink } from '../../types';
import { MediaUploadField } from './MediaUploadField';

interface AdminSocialsTabProps {
  socials: SocialLink[];
  adminUid: string;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const EMPTY_SOCIAL = {
  platform: '',
  handle: '',
  url: 'https://',
  avatarUrl: '',
  published: true,
  order: 1,
};

export function AdminSocialsTab({
  socials,
  adminUid,
  onChanged,
  onNotify,
}: AdminSocialsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_SOCIAL);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_SOCIAL, order: socials.length + 1 });
    setErrorMsg(null);
    setShowForm(true);
  };

  const openEdit = (item: SocialLink) => {
    setEditingId(item.id);
    setForm({
      platform: item.platform,
      handle: item.handle,
      url: item.url,
      avatarUrl: item.avatarUrl || '',
      published: item.published,
      order: item.order,
    });
    setErrorMsg(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      if (editingId) {
        await updateSocialLink(editingId, form);
        onNotify('Réseau social mis à jour.');
      } else {
        await createSocialLink(form, adminUid);
        onNotify('Réseau social ajouté.');
      }
      setShowForm(false);
      setEditingId(null);
      await onChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error && !err.message.startsWith('{') ? err.message : 'Erreur lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (item: SocialLink) => {
    try {
      await updateSocialLink(item.id, { ...item, published: !item.published });
      await onChanged();
    } catch {
      onNotify('Impossible de modifier la visibilité.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteSocialLink(id);
      setConfirmDeleteId(null);
      onNotify('Réseau social supprimé.');
      await onChanged();
    } catch {
      onNotify('Impossible de supprimer ce lien.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl font-medium text-[#111315]">
            Réseaux sociaux
          </h2>
          <p className="text-sm text-[#7C8591] mt-1">
            Gérez les liens affichés à côté de votre formulaire newsletter.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111315] text-white text-xs font-semibold rounded-full hover:bg-[#272A2E] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un réseau</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="border border-[#E5E9EE] bg-[#F4F6F8]/60 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E9EE]">
            <h3 className="text-sm font-semibold text-[#111315]">
              {editingId ? 'Modifier le réseau' : 'Nouveau réseau'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-[#7C8591] hover:text-[#111315] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Plateforme *</span>
              <input
                type="text"
                required
                maxLength={50}
                value={form.platform}
                onChange={(e) => setForm({ ...form, platform: e.target.value })}
                placeholder="YouTube, LinkedIn, Instagram..."
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Identifiant affiché *</span>
              <input
                type="text"
                required
                maxLength={80}
                value={form.handle}
                onChange={(e) => setForm({ ...form, handle: e.target.value })}
                placeholder="@votrecompte"
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm font-mono focus:outline-none focus:border-[#111315]"
              />
            </label>
          </div>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#111315]">URL (https://) *</span>
            <input
              type="url"
              required
              maxLength={600}
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm font-mono focus:outline-none focus:border-[#111315]"
            />
          </label>
          <MediaUploadField
            label="Icône, photo ou boucle vidéo (optionnel)"
            value={form.avatarUrl}
            onChange={(url) => setForm({ ...form, avatarUrl: url })}
            folder="socials"
            aspectClass="aspect-square max-w-[160px]"
          />

          <div className="flex flex-wrap items-center gap-6">
            <label className="block space-y-1.5 w-28">
              <span className="text-xs font-medium text-[#111315]">Ordre</span>
              <input
                type="number"
                min={0}
                max={9999}
                value={form.order}
                onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm font-mono tabular-nums focus:outline-none focus:border-[#111315]"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[#111315] cursor-pointer pt-5">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="accent-[#111315]"
              />
              <span>Publié</span>
            </label>
          </div>

          {errorMsg && <p className="text-xs text-[#991B1B]">{errorMsg}</p>}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-[#111315] text-white text-xs font-semibold rounded-full hover:bg-[#111315] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Enregistrement...' : 'Enregistrer'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2.5 text-xs font-medium text-[#7C8591] hover:text-[#111315] cursor-pointer"
            >
              Annuler
            </button>
          </div>
        </form>
      )}

      {socials.length === 0 ? (
        <div className="border border-dashed border-[#E5E9EE] p-10 text-center">
          <p className="text-sm text-[#7C8591]">Aucun réseau enregistré.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#E5E9EE] border-y border-[#E5E9EE]">
          {socials.map((item) => (
            <div key={item.id} className="py-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-base font-medium text-[#111315]">
                  {item.platform}{' '}
                  {!item.published && (
                    <span className="text-xs text-[#991B1B] ml-2">Masqué</span>
                  )}
                </p>
                <p className="text-xs font-mono text-[#7C8591] truncate">{item.handle} · {item.url}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleTogglePublished(item)}
                  className="p-2 text-[#7C8591] hover:text-[#111315] hover:bg-[#F4F6F8] cursor-pointer"
                >
                  {item.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="p-2 text-[#7C8591] hover:text-[#111315] hover:bg-[#F4F6F8] cursor-pointer"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                {confirmDeleteId === item.id ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="px-2.5 py-1.5 bg-[#991B1B] text-white text-xs font-semibold rounded-full cursor-pointer"
                  >
                    Confirmer
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="p-2 text-[#7C8591] hover:text-[#991B1B] hover:bg-[#F4F6F8] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
