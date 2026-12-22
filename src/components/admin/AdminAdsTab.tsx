import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ClipboardPaste,
  Eye,
  Film,
  Image as ImageIcon,
  Link2,
  Loader2,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AD_ACCENT_PRESETS,
  AD_BADGE_PRESETS,
  createAdBanner,
  deleteAdBanner,
  updateAdBanner,
  type AdBannerInput,
} from '../../services/homeService';
import {
  isVideoMediaUrl,
  normalizeMediaUrl,
  uploadMediaFile,
} from '../../services/storageService';
import type { AdBanner } from '../../types';
import { AdBannerCard } from '../AdBannerCard';
import { SmartImage } from '../SmartImage';
import { MediaUploadField } from './MediaUploadField';

interface AdminAdsTabProps {
  ads: AdBanner[];
  adminUid: string;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const EMPTY_FORM: AdBannerInput = {
  title: '',
  sponsorName: '',
  badgeLabel: 'Sponsorisé',
  description: '',
  mediaType: 'images',
  imageUrls: [],
  videoUrl: '',
  posterUrl: '',
  autoScrollSeconds: 4,
  ctaLabel: 'Découvrir',
  ctaUrl: '',
  promoCode: '',
  accentColor: '#1D9BF0',
  aspectRatio: '16/9',
  showOnHome: true,
  published: true,
  order: 0,
};

export function AdminAdsTab({ ads, adminUid, onChanged, onNotify }: AdminAdsTabProps) {
  const imageInputId = useId();
  const imageFileRef = useRef<HTMLInputElement | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<AdBannerInput>(EMPTY_FORM);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewAd: AdBanner = useMemo(
    () => ({
      id: editingId || 'preview',
      ownerId: adminUid,
      ...form,
      imageUrls: form.imageUrls.map(normalizeMediaUrl).filter(Boolean),
      videoUrl: normalizeMediaUrl(form.videoUrl),
      posterUrl: normalizeMediaUrl(form.posterUrl),
    }),
    [editingId, adminUid, form],
  );

  const startCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, order: ads.length });
    setNewImageUrl('');
    setErrorMsg(null);
    setFormOpen(true);
  };

  const startEdit = (ad: AdBanner) => {
    setEditingId(ad.id);
    setForm({
      title: ad.title || '',
      sponsorName: ad.sponsorName || '',
      badgeLabel: ad.badgeLabel || 'Sponsorisé',
      description: ad.description || '',
      mediaType: ad.mediaType === 'video' ? 'video' : 'images',
      imageUrls: Array.isArray(ad.imageUrls) ? [...ad.imageUrls] : [],
      videoUrl: ad.videoUrl || '',
      posterUrl: ad.posterUrl || '',
      autoScrollSeconds: ad.autoScrollSeconds || 4,
      ctaLabel: ad.ctaLabel || '',
      ctaUrl: ad.ctaUrl || '',
      promoCode: ad.promoCode || '',
      accentColor: ad.accentColor || '#1D9BF0',
      aspectRatio:
        ad.aspectRatio === '4/3' || ad.aspectRatio === '21/9' ? ad.aspectRatio : '16/9',
      showOnHome: Boolean(ad.showOnHome),
      published: Boolean(ad.published),
      order: ad.order ?? 0,
    });
    setNewImageUrl('');
    setErrorMsg(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setErrorMsg(null);
  };

  const addImageUrlsFromText = (rawText: string) => {
    const candidates = rawText
      .split(/[\n,]+/)
      .map(normalizeMediaUrl)
      .filter(Boolean);

    if (candidates.length === 0) return;

    const validUrls: string[] = [];
    for (const candidate of candidates) {
      if (!candidate.startsWith('https://')) {
        setErrorMsg('Chaque lien Cloudinary doit commencer par https://');
        return;
      }
      if (isVideoMediaUrl(candidate)) {
        setErrorMsg(
          'Ce lien semble être une vidéo Cloudinary. Passez sur l’onglet « Vidéo auto-lue » pour l’ajouter.',
        );
        return;
      }
      validUrls.push(candidate);
    }

    const remaining = 8 - form.imageUrls.length;
    if (remaining <= 0) {
      setErrorMsg('Maximum 8 images par diaporama.');
      return;
    }

    setErrorMsg(null);
    setForm((prev) => ({
      ...prev,
      imageUrls: [...prev.imageUrls, ...validUrls].slice(0, 8),
    }));
    setNewImageUrl('');
    onNotify(
      validUrls.length > 1
        ? `${Math.min(validUrls.length, remaining)} images ajoutées au diaporama.`
        : 'Image ajoutée au diaporama.',
    );
  };

  const handlePasteImages = async () => {
    setErrorMsg(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        addImageUrlsFromText(text);
      } else {
        setErrorMsg('Le presse-papiers est vide.');
      }
    } catch {
      setErrorMsg('Collez le lien avec Ctrl+V / Cmd+V dans le champ.');
    }
  };

  const handleUploadSlideImage = async (file: File) => {
    if (form.imageUrls.length >= 8) {
      setErrorMsg('Maximum 8 images par diaporama.');
      return;
    }
    setErrorMsg(null);
    setUploadingImg(true);
    setUploadProgress(0);
    try {
      const result = await uploadMediaFile(file, 'ads', (pct) => setUploadProgress(pct));
      setForm((prev) => ({
        ...prev,
        imageUrls: [...prev.imageUrls, result.url].slice(0, 8),
      }));
      onNotify('Image ajoutée au diaporama.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Impossible de téléverser cette image.',
      );
    } finally {
      setUploadingImg(false);
      if (imageFileRef.current) imageFileRef.current.value = '';
    }
  };

  const removeSlideImage = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      imageUrls: prev.imageUrls.filter((_, i) => i !== idx),
    }));
  };

  const moveSlideImage = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= form.imageUrls.length) return;
    const next = [...form.imageUrls];
    [next[idx], next[target]] = [next[target], next[idx]];
    setForm((prev) => ({ ...prev, imageUrls: next }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const payload: AdBannerInput = {
        ...form,
        imageUrls: form.imageUrls.map(normalizeMediaUrl).filter(Boolean),
        videoUrl: normalizeMediaUrl(form.videoUrl),
        posterUrl: normalizeMediaUrl(form.posterUrl),
      };
      if (editingId) {
        await updateAdBanner(editingId, payload);
        onNotify('Publicité mise à jour.');
      } else {
        await createAdBanner(payload, adminUid);
        onNotify('Publicité créée et enregistrée.');
      }
      closeForm();
      await onChanged();
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Impossible d’enregistrer la publicité.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setErrorMsg(null);
    try {
      await deleteAdBanner(id);
      onNotify('Publicité supprimée.');
      await onChanged();
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Impossible de supprimer la publicité.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  const showLiveCardPreview =
    Boolean(form.title.trim()) ||
    Boolean(form.videoUrl.trim()) ||
    form.imageUrls.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#111315] inline-flex items-center gap-2">
            <Megaphone className="w-5 h-5" />
            <span>Publicités & bannières</span>
          </h2>
          <p className="text-xs font-bold text-[#565F6B] mt-1">
            Collez vos liens Cloudinary (images en diaporama ou vidéo auto-lue) avec aperçu en direct.
          </p>
        </div>

        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#111315] text-white text-xs font-bold hover:bg-[#272A2E] transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Nouvelle publicité</span>
        </button>
      </div>

      {errorMsg && !formOpen && (
        <div
          role="alert"
          className="rounded-2xl border border-[#991B1B]/25 bg-[#991B1B]/5 px-4 py-3 text-xs font-bold text-[#991B1B]"
        >
          {errorMsg}
        </div>
      )}

      {/* Editor Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#F4F6F8] border border-[#E5E9EE] p-4 sm:p-5 space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#111315]">
              {editingId ? 'Modifier la publicité' : 'Créer une publicité'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              className="w-8 h-8 rounded-full bg-white border border-[#E5E9EE] flex items-center justify-center text-[#565F6B] hover:text-[#111315] cursor-pointer"
              aria-label="Fermer le formulaire"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-[#991B1B]/25 bg-[#991B1B]/5 px-3.5 py-2.5 text-xs font-bold text-[#991B1B]"
            >
              {errorMsg}
            </div>
          )}

          {/* Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#111315]">Titre *</span>
              <input
                type="text"
                required
                maxLength={100}
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Ex. Offre spéciale lancement"
                className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#E5E9EE] text-xs font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#111315]">Nom du sponsor / marque</span>
              <input
                type="text"
                maxLength={60}
                value={form.sponsorName}
                onChange={(e) => setForm((p) => ({ ...p, sponsorName: e.target.value }))}
                placeholder="Ex. Mon Studio"
                className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#E5E9EE] text-xs font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </label>
          </div>

          {/* Badge Presets */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-[#111315] block">Badge d’en-tête</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {AD_BADGE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, badgeLabel: preset }))}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                    form.badgeLabel === preset
                      ? 'bg-[#111315] text-white'
                      : 'bg-white border border-[#E5E9EE] text-[#565F6B] hover:text-[#111315]'
                  }`}
                >
                  {preset}
                </button>
              ))}
              <input
                type="text"
                maxLength={30}
                value={form.badgeLabel}
                onChange={(e) => setForm((p) => ({ ...p, badgeLabel: e.target.value }))}
                placeholder="Personnalisé"
                className="h-7 px-3 rounded-full bg-white border border-[#E5E9EE] text-[11px] font-bold text-[#111315] w-32 focus:outline-none focus:border-[#111315]"
              />
            </div>
          </div>

          {/* Description */}
          <label className="space-y-1 block">
            <span className="text-xs font-bold text-[#111315]">Description</span>
            <textarea
              rows={3}
              maxLength={420}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Présentez l’offre, le produit ou le jeu annoncé..."
              className="w-full p-3 rounded-xl bg-white border border-[#E5E9EE] text-xs font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
            />
          </label>

          {/* Media Type Switcher — Cloudinary Link First */}
          <div className="space-y-3 rounded-2xl bg-white border border-[#E5E9EE] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#111315]">Format média (liens Cloudinary)</span>
              <div className="inline-flex rounded-full bg-[#F4F6F8] p-1 border border-[#E5E9EE]">
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, mediaType: 'images' }))}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    form.mediaType === 'images' ? 'bg-[#111315] text-white' : 'text-[#565F6B]'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Images (diaporama)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, mediaType: 'video' }))}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    form.mediaType === 'video' ? 'bg-[#111315] text-white' : 'text-[#565F6B]'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Vidéo auto-lue</span>
                </button>
              </div>
            </div>

            {form.mediaType === 'images' ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative flex-1 min-w-[200px]">
                    <Link2 className="w-3.5 h-3.5 text-[#7C8591] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addImageUrlsFromText(newImageUrl);
                        }
                      }}
                      placeholder="Collez un lien image Cloudinary (https://res.cloudinary.com/...)"
                      className="w-full h-10 pl-8.5 pr-3 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-xs font-mono text-[#111315] focus:outline-none focus:border-[#111315]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void handlePasteImages()}
                    className="h-10 px-3 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-xs font-bold text-[#111315] hover:bg-[#E5E9EE] inline-flex items-center gap-1.5 cursor-pointer"
                    title="Coller depuis le presse-papiers"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Coller</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => addImageUrlsFromText(newImageUrl)}
                    className="h-10 px-4 rounded-xl bg-[#111315] text-white text-xs font-bold hover:bg-[#272A2E] cursor-pointer"
                  >
                    Ajouter ({form.imageUrls.length}/8)
                  </button>
                </div>

                <p className="text-[11px] font-bold text-[#565F6B]">
                  Collez directement l’URL Cloudinary de chaque image (vous pouvez aussi en coller plusieurs séparées par des virgules).
                </p>

                {form.imageUrls.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {form.imageUrls.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="rounded-xl overflow-hidden border border-[#E5E9EE] bg-[#F4F6F8] flex flex-col"
                      >
                        <div className="aspect-[16/10] w-full overflow-hidden">
                          <SmartImage
                            src={url}
                            alt={`Diapositive ${idx + 1}`}
                            fallbackTitle="Lien invalide"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="p-1.5 flex items-center justify-between gap-1">
                          <span className="text-[10px] font-bold text-[#565F6B] px-1">
                            #{idx + 1}
                          </span>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveSlideImage(idx, -1)}
                              className="w-6 h-6 rounded-full hover:bg-[#E5E9EE] flex items-center justify-center disabled:opacity-30 cursor-pointer"
                              aria-label="Déplacer avant"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === form.imageUrls.length - 1}
                              onClick={() => moveSlideImage(idx, 1)}
                              className="w-6 h-6 rounded-full hover:bg-[#E5E9EE] flex items-center justify-center disabled:opacity-30 cursor-pointer"
                              aria-label="Déplacer après"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSlideImage(idx)}
                              className="w-6 h-6 rounded-full hover:bg-rose-100 text-[#991B1B] flex items-center justify-center cursor-pointer"
                              aria-label="Retirer l’image"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <label className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EAEEF2]">
                  <span className="text-xs font-bold text-[#111315]">
                    Défilement automatique : {form.autoScrollSeconds} s par image
                  </span>
                  <input
                    type="range"
                    min={2}
                    max={15}
                    step={1}
                    value={form.autoScrollSeconds}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, autoScrollSeconds: Number(e.target.value) }))
                    }
                    className="w-40 accent-[#111315]"
                  />
                </label>

                <details className="pt-1">
                  <summary className="text-[11px] font-bold text-[#565F6B] hover:text-[#111315] cursor-pointer inline-flex items-center gap-1.5 list-none">
                    <Upload className="w-3 h-3" />
                    <span>Ou téléverser depuis l’appareil (optionnel)</span>
                  </summary>
                  <div className="mt-2">
                    <input
                      id={imageInputId}
                      ref={imageFileRef}
                      type="file"
                      accept="image/*"
                      disabled={uploadingImg || form.imageUrls.length >= 8}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleUploadSlideImage(file);
                      }}
                      className="sr-only"
                    />
                    <label
                      htmlFor={imageInputId}
                      className={`inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-xs font-bold text-[#111315] cursor-pointer ${
                        uploadingImg || form.imageUrls.length >= 8 ? 'opacity-50 pointer-events-none' : ''
                      }`}
                    >
                      {uploadingImg ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {uploadingImg
                          ? `Téléversement ${uploadProgress}%`
                          : 'Choisir une image sur l’appareil'}
                      </span>
                    </label>
                  </div>
                </details>
              </div>
            ) : (
              <div className="space-y-4">
                <MediaUploadField
                  label="Lien vidéo Cloudinary (MP4 / WebM)"
                  value={form.videoUrl}
                  onChange={(url) => setForm((p) => ({ ...p, videoUrl: url }))}
                  folder="ads"
                  accept="video/mp4,video/webm,video/quicktime"
                  helperText="Copiez le lien direct de votre vidéo Cloudinary (https://res.cloudinary.com/.../video/upload/...). Elle se lit automatiquement dès que le cadre apparaît à l’écran."
                />
                <MediaUploadField
                  label="Image de couverture / poster Cloudinary (optionnel)"
                  value={form.posterUrl}
                  onChange={(url) => setForm((p) => ({ ...p, posterUrl: url }))}
                  folder="ads"
                  accept="image/*"
                  helperText="Optionnel : une miniature est automatiquement générée pour les vidéos Cloudinary."
                />
              </div>
            )}
          </div>

          {/* Real Live Card Preview */}
          {showLiveCardPreview && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#111315]">
                <Eye className="w-4 h-4 text-[#1D9BF0]" />
                <span>Aperçu en direct sur le site</span>
              </div>
              <div className="max-w-lg">
                <AdBannerCard ad={previewAd} onNotify={onNotify} previewMode />
              </div>
            </div>
          )}

          {/* CTA + Promo Code */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#111315]">Texte du bouton CTA</span>
              <input
                type="text"
                maxLength={40}
                value={form.ctaLabel}
                onChange={(e) => setForm((p) => ({ ...p, ctaLabel: e.target.value }))}
                placeholder="Découvrir"
                className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#E5E9EE] text-xs font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#111315]">Lien HTTPS du bouton</span>
              <input
                type="url"
                maxLength={600}
                value={form.ctaUrl}
                onChange={(e) => setForm((p) => ({ ...p, ctaUrl: e.target.value }))}
                placeholder="https://..."
                className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#E5E9EE] text-xs font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#111315]">Code promo (optionnel)</span>
              <input
                type="text"
                maxLength={40}
                value={form.promoCode}
                onChange={(e) => setForm((p) => ({ ...p, promoCode: e.target.value }))}
                placeholder="Ex. PVL20"
                className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#E5E9EE] text-xs font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </label>
          </div>

          {/* Style, Format & Visibility */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-center">
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-[#111315] block">Couleur d’accent</span>
              <div className="flex items-center gap-2">
                {AD_ACCENT_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, accentColor: hex }))}
                    aria-label={`Choisir la couleur ${hex}`}
                    className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                      form.accentColor === hex ? 'ring-2 ring-offset-2 ring-[#111315] scale-110' : ''
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#111315]">Format du cadre</span>
              <select
                value={form.aspectRatio}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    aspectRatio: e.target.value as '16/9' | '4/3' | '21/9',
                  }))
                }
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#E5E9EE] text-xs font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
              >
                <option value="16/9">Standard 16:9</option>
                <option value="4/3">Classique 4:3</option>
                <option value="21/9">Bannière large 21:9</option>
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-xs font-bold text-[#111315]">Ordre d’affichage</span>
              <input
                type="number"
                min={0}
                max={9999}
                value={form.order}
                onChange={(e) =>
                  setForm((p) => ({ ...p, order: Math.max(0, Number(e.target.value) || 0) }))
                }
                className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#E5E9EE] text-xs font-bold text-[#111315] focus:outline-none focus:border-[#111315]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-[#111315]">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                className="w-4 h-4 accent-[#111315]"
              />
              <span>Publiée (visible publiquement)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-[#111315]">
              <input
                type="checkbox"
                checked={form.showOnHome}
                onChange={(e) => setForm((p) => ({ ...p, showOnHome: e.target.checked }))}
                className="w-4 h-4 accent-[#111315]"
              />
              <span>Afficher dans l’Accueil</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5E9EE]">
            <button
              type="button"
              onClick={closeForm}
              className="h-10 px-4 rounded-full bg-white border border-[#E5E9EE] text-xs font-bold text-[#565F6B] hover:text-[#111315] cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving || uploadingImg}
              className="h-10 px-5 rounded-full bg-[#111315] text-white text-xs font-bold hover:bg-[#272A2E] disabled:opacity-60 cursor-pointer"
            >
              {saving
                ? 'Enregistrement...'
                : editingId
                  ? 'Mettre à jour'
                  : 'Créer la publicité'}
            </button>
          </div>
        </form>
      )}

      {/* Existing Ads List */}
      {ads.length === 0 ? (
        <div className="rounded-2xl bg-[#F4F6F8] border border-dashed border-[#D5DCE3] p-8 text-center">
          <p className="text-sm font-bold text-[#111315]">Aucune publicité créée</p>
          <p className="text-xs font-bold text-[#565F6B] mt-1">
            Cliquez sur « Nouvelle publicité » pour coller vos liens images ou vidéos Cloudinary.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {ads.map((ad) => {
            const thumb =
              ad.mediaType === 'video' ? ad.posterUrl || ad.videoUrl : ad.imageUrls?.[0] || '';
            return (
              <div
                key={ad.id}
                className="rounded-2xl border border-[#E5E9EE] bg-white p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5"
              >
                <div className="w-full sm:w-28 aspect-[16/10] rounded-xl overflow-hidden bg-[#F4F6F8] border border-[#E5E9EE] shrink-0">
                  {thumb ? (
                    <SmartImage
                      src={thumb}
                      alt={ad.title}
                      interactiveVideo={ad.mediaType === 'video' && !ad.posterUrl}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#565F6B]">
                      {ad.mediaType === 'video' ? (
                        <Film className="w-5 h-5" />
                      ) : (
                        <ImageIcon className="w-5 h-5" />
                      )}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: ad.accentColor || '#111315' }}
                    >
                      {ad.badgeLabel || 'Sponsorisé'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#F4F6F8] text-[10px] font-bold text-[#111315]">
                      {ad.mediaType === 'video'
                        ? 'Vidéo auto'
                        : `${ad.imageUrls?.length || 0} image(s)`}
                    </span>
                    {!ad.published && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-[10px] font-bold text-amber-900">
                        Brouillon
                      </span>
                    )}
                    {ad.published && !ad.showOnHome && (
                      <span className="px-2 py-0.5 rounded-full bg-[#F4F6F8] text-[10px] font-bold text-[#565F6B]">
                        Masquée de l’Accueil
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-[#111315] truncate">{ad.title}</p>
                  <p className="text-[11px] font-bold text-[#565F6B] truncate">
                    {ad.sponsorName ? `${ad.sponsorName} · ` : ''}Ordre #{ad.order ?? 0}
                    {ad.promoCode ? ` · Code : ${ad.promoCode}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(ad)}
                    className="h-9 px-3.5 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-xs font-bold text-[#111315] hover:bg-[#E5E9EE] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Modifier</span>
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === ad.id}
                    onClick={() => void handleDelete(ad.id)}
                    className="w-9 h-9 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-[#991B1B] hover:bg-rose-50 flex items-center justify-center disabled:opacity-50 cursor-pointer"
                    aria-label={`Supprimer ${ad.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
