import { useState, type FormEvent } from 'react';
import { Copy, Eye, EyeOff, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import {
  createAffiliateLink,
  deleteAffiliateLink,
  updateAffiliateLink,
} from '../../services/portfolioService';
import {
  CATEGORY_LABELS,
  type AffiliateCategory,
  type AffiliateLink,
} from '../../types';
import { MediaUploadField } from './MediaUploadField';

interface AdminLinksTabProps {
  links: AffiliateLink[];
  adminUid: string;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const EMPTY_FORM = {
  title: '',
  category: 'ia' as AffiliateCategory,
  description: '',
  url: 'https://',
  promoCode: '',
  offerLabel: '',
  mediaUrl: '',
  featured: false,
  published: true,
  order: 1,
};

export function AdminLinksTab({ links, adminUid, onChanged, onNotify }: AdminLinksTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, order: links.length + 1 });
    setErrorMsg(null);
    setShowForm(true);
  };

  const openEdit = (item: AffiliateLink) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      category: item.category,
      description: item.description,
      url: item.url,
      promoCode: item.promoCode,
      offerLabel: item.offerLabel,
      mediaUrl: item.mediaUrl || '',
      featured: item.featured,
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
        await updateAffiliateLink(editingId, form);
        onNotify('Lien affilié mis à jour.');
      } else {
        await createAffiliateLink(form, adminUid);
        onNotify('Nouveau lien affilié publié.');
      }
      setShowForm(false);
      setEditingId(null);
      await onChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error && !err.message.startsWith('{') ? err.message : 'Échec de la sauvegarde du lien.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (item: AffiliateLink) => {
    try {
      await updateAffiliateLink(item.id, {
        title: item.title,
        category: item.category,
        description: item.description,
        url: item.url,
        promoCode: item.promoCode,
        offerLabel: item.offerLabel,
        mediaUrl: item.mediaUrl || '',
        featured: item.featured,
        published: !item.published,
        order: item.order,
      });
      onNotify(item.published ? 'Lien masqué du portfolio.' : 'Lien publié.');
      await onChanged();
    } catch {
      onNotify('Impossible de modifier la visibilité.');
    }
  };

  const handleToggleFeatured = async (item: AffiliateLink) => {
    try {
      await updateAffiliateLink(item.id, {
        title: item.title,
        category: item.category,
        description: item.description,
        url: item.url,
        promoCode: item.promoCode,
        offerLabel: item.offerLabel,
        mediaUrl: item.mediaUrl || '',
        featured: !item.featured,
        published: item.published,
        order: item.order,
      });
      await onChanged();
    } catch {
      onNotify('Impossible de mettre à jour le statut.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAffiliateLink(id);
      setConfirmDeleteId(null);
      onNotify('Lien affilié supprimé.');
      await onChanged();
    } catch {
      onNotify('Impossible de supprimer ce lien.');
    }
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      onNotify('URL copiée dans le presse-papiers.');
    } catch {
      onNotify('Copie impossible.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl font-medium text-[#111315]">
            Liens d’affiliation
          </h2>
          <p className="text-sm text-[#7C8591] mt-1">
            Ajoutez vos liens partenaires, codes promo et recommandations par catégorie.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111315] text-white text-xs font-semibold rounded-full hover:bg-[#272A2E] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un lien</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="border border-[#E5E9EE] bg-[#F4F6F8]/60 rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E9EE]">
            <h3 className="text-sm font-semibold text-[#111315]">
              {editingId ? 'Modifier le lien affilié' : 'Nouveau lien affilié'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-[#7C8591] hover:text-[#111315] cursor-pointer"
              aria-label="Fermer le formulaire"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Nom du service *</span>
              <input
                type="text"
                required
                maxLength={80}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex : Notion"
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Catégorie *</span>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as AffiliateCategory })
                }
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
              >
                {(Object.keys(CATEGORY_LABELS) as AffiliateCategory[]).map((key) => (
                  <option key={key} value={key}>
                    {CATEGORY_LABELS[key]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#111315]">URL d’affiliation (https://) *</span>
            <input
              type="url"
              required
              maxLength={600}
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="https://service.com/?ref=votre-code"
              className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#111315]">Description / recommandation *</span>
            <textarea
              required
              rows={3}
              maxLength={360}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Expliquez en 1 à 2 phrases pourquoi vous recommandez cet outil."
              className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Libellé d’offre (optionnel)</span>
              <input
                type="text"
                maxLength={80}
                value={form.offerLabel}
                onChange={(e) => setForm({ ...form, offerLabel: e.target.value })}
                placeholder="Ex : -20 % la 1re année"
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Code promo (optionnel)</span>
              <input
                type="text"
                maxLength={40}
                value={form.promoCode}
                onChange={(e) => setForm({ ...form, promoCode: e.target.value })}
                placeholder="Ex : ATELIER20"
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Ordre d’affichage</span>
              <input
                type="number"
                min={0}
                max={9999}
                value={form.order}
                onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm font-mono tabular-nums text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </label>
          </div>

          <MediaUploadField
            label="Visuel ou vidéo de présentation (optionnel)"
            value={form.mediaUrl}
            onChange={(url) => setForm({ ...form, mediaUrl: url })}
            folder="links"
          />

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#111315] cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="accent-[#111315]"
              />
              <span>Mettre en avant (« Coup de cœur »)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-[#111315] cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="accent-[#111315]"
              />
              <span>Publié sur le portfolio</span>
            </label>
          </div>

          {errorMsg && (
            <p className="text-xs text-[#991B1B]" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-[#111315] text-white text-xs font-semibold rounded-full hover:bg-[#111315] disabled:opacity-60 transition-colors cursor-pointer"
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

      {links.length === 0 ? (
        <div className="border border-dashed border-[#E5E9EE] p-10 text-center">
          <p className="text-sm text-[#7C8591]">
            Aucun lien enregistré dans la base en ligne pour le moment.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E5E9EE] border-y border-[#E5E9EE]">
          {links.map((item) => (
            <div
              key={item.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C8591]">
                  <span className="font-mono tabular-nums">#{item.order}</span>
                  <span aria-hidden="true">·</span>
                  <span>{CATEGORY_LABELS[item.category]}</span>
                  {item.featured && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#111315] font-medium">Coup de cœur</span>
                    </>
                  )}
                  {!item.published && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#991B1B] font-medium">Masqué</span>
                    </>
                  )}
                </div>
                <p className="font-display font-bold text-lg font-medium text-[#111315] mt-0.5">
                  {item.title}
                </p>
                <p className="text-xs font-mono text-[#7C8591] truncate max-w-md">{item.url}</p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyUrl(item.url)}
                  title="Copier le lien"
                  className="p-2 text-[#7C8591] hover:text-[#111315] hover:bg-[#F4F6F8] cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleFeatured(item)}
                  title={item.featured ? 'Retirer coup de cœur' : 'Marquer coup de cœur'}
                  className={`p-2 hover:bg-[#F4F6F8] cursor-pointer ${
                    item.featured ? 'text-[#111315]' : 'text-[#7C8591]'
                  }`}
                >
                  <Star className="w-4 h-4" fill={item.featured ? 'currentColor' : 'none'} />
                </button>
                <button
                  type="button"
                  onClick={() => handleTogglePublished(item)}
                  title={item.published ? 'Masquer' : 'Publier'}
                  className="p-2 text-[#7C8591] hover:text-[#111315] hover:bg-[#F4F6F8] cursor-pointer"
                >
                  {item.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  title="Modifier"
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
                    title="Supprimer"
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
