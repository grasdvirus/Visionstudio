import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  PROJECT_AI_IMAGE_PATH,
  PROJECT_NEWSLETTER_IMAGE_PATH,
  PROJECT_SAAS_IMAGE_PATH,
} from '../../data/defaultContent';
import {
  createProject,
  deleteProject,
  updateProject,
} from '../../services/portfolioService';
import type { ProjectItem } from '../../types';

interface AdminProjectsTabProps {
  projects: ProjectItem[];
  adminUid: string;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const IMAGE_PRESETS = [
  { label: 'Atelier IA', url: PROJECT_AI_IMAGE_PATH },
  { label: 'Architecture SaaS', url: PROJECT_SAAS_IMAGE_PATH },
  { label: 'Édition Newsletter', url: PROJECT_NEWSLETTER_IMAGE_PATH },
];

const EMPTY_PROJECT = {
  title: '',
  category: 'Projet produit',
  year: String(new Date().getFullYear()),
  summary: '',
  description: '',
  role: '',
  toolsText: '',
  externalUrl: '',
  imageUrl: PROJECT_AI_IMAGE_PATH,
  layout: 'compact' as 'large' | 'compact',
  published: true,
  order: 1,
};

export function AdminProjectsTab({
  projects,
  adminUid,
  onChanged,
  onNotify,
}: AdminProjectsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_PROJECT, order: projects.length + 1 });
    setErrorMsg(null);
    setShowForm(true);
  };

  const openEdit = (p: ProjectItem) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      category: p.category,
      year: p.year,
      summary: p.summary,
      description: p.description,
      role: p.role,
      toolsText: p.tools.join(', '),
      externalUrl: p.externalUrl,
      imageUrl: p.imageUrl,
      layout: p.layout,
      published: p.published,
      order: p.order,
    });
    setErrorMsg(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    const tools = form.toolsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    const payload = {
      title: form.title,
      category: form.category,
      year: form.year,
      summary: form.summary,
      description: form.description,
      role: form.role,
      tools,
      externalUrl: form.externalUrl,
      imageUrl: form.imageUrl,
      layout: form.layout,
      published: form.published,
      order: form.order,
    };

    try {
      if (editingId) {
        await updateProject(editingId, payload);
        onNotify('Projet mis à jour.');
      } else {
        await createProject(payload, adminUid);
        onNotify('Projet ajouté.');
      }
      setShowForm(false);
      setEditingId(null);
      await onChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error && !err.message.startsWith('{') ? err.message : 'Échec de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (p: ProjectItem) => {
    try {
      await updateProject(p.id, { ...p, published: !p.published });
      onNotify(p.published ? 'Projet masqué.' : 'Projet publié.');
      await onChanged();
    } catch {
      onNotify('Impossible de modifier la visibilité.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteProject(id);
      setConfirmDeleteId(null);
      onNotify('Projet supprimé.');
      await onChanged();
    } catch {
      onNotify('Impossible de supprimer ce projet.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl font-medium text-[#111315]">
            Sélection de projets
          </h2>
          <p className="text-sm text-[#7C8591] mt-1">
            Présentez vos réalisations, guides ou études de cas dans la grille éditoriale.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111315] text-white text-xs font-semibold rounded-full hover:bg-[#272A2E] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un projet</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="border border-[#E5E9EE] bg-[#F4F6F8]/60 rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E5E9EE]">
            <h3 className="text-sm font-semibold text-[#111315]">
              {editingId ? 'Modifier le projet' : 'Nouveau projet'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-[#7C8591] hover:text-[#111315] cursor-pointer"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-[#111315]">Titre *</span>
              <input
                type="text"
                required
                maxLength={100}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Année *</span>
              <input
                type="text"
                required
                maxLength={12}
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm font-mono focus:outline-none focus:border-[#111315]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Catégorie *</span>
              <input
                type="text"
                required
                maxLength={60}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Rôle</span>
              <input
                type="text"
                maxLength={80}
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#111315]">Résumé court (carte) *</span>
            <input
              type="text"
              required
              maxLength={240}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#111315]">Description complète (lightbox) *</span>
            <textarea
              required
              rows={4}
              maxLength={2000}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Outils utilisés (séparés par virgule)</span>
              <input
                type="text"
                value={form.toolsText}
                onChange={(e) => setForm({ ...form, toolsText: e.target.value })}
                placeholder="Notion, Cursor, Figma"
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Lien externe (optionnel, https://)</span>
              <input
                type="url"
                maxLength={600}
                value={form.externalUrl}
                onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm font-mono focus:outline-none focus:border-[#111315]"
              />
            </label>
          </div>

          <div className="space-y-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Visuel (URL https:// ou preset)</span>
              <input
                type="text"
                maxLength={600}
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-xs font-mono focus:outline-none focus:border-[#111315]"
              />
            </label>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#7C8591]">Visuels inclus :</span>
              {IMAGE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setForm({ ...form, imageUrl: preset.url })}
                  className="underline underline-offset-4 text-[#111315] hover:text-[#111315] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#111315]">Format dans la grille</span>
              <select
                value={form.layout}
                onChange={(e) => setForm({ ...form, layout: e.target.value as 'large' | 'compact' })}
                className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-sm focus:outline-none focus:border-[#111315]"
              >
                <option value="large">Grand format (pleine largeur)</option>
                <option value="compact">Compact (2 colonnes)</option>
              </select>
            </label>
            <label className="block space-y-1.5">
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

      {projects.length === 0 ? (
        <div className="border border-dashed border-[#E5E9EE] p-10 text-center">
          <p className="text-sm text-[#7C8591]">Aucun projet enregistré pour le moment.</p>
        </div>
      ) : (
        <div className="divide-y divide-[#E5E9EE] border-y border-[#E5E9EE]">
          {projects.map((p) => (
            <div key={p.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#7C8591]">
                  <span className="font-mono tabular-nums">#{p.order}</span>
                  <span aria-hidden="true">·</span>
                  <span>{p.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{p.year}</span>
                  {!p.published && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#991B1B] font-medium">Masqué</span>
                    </>
                  )}
                </div>
                <p className="font-display font-bold text-lg font-medium text-[#111315] mt-0.5">
                  {p.title}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleTogglePublished(p)}
                  className="p-2 text-[#7C8591] hover:text-[#111315] hover:bg-[#F4F6F8] cursor-pointer"
                  title={p.published ? 'Masquer' : 'Publier'}
                >
                  {p.published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="p-2 text-[#7C8591] hover:text-[#111315] hover:bg-[#F4F6F8] cursor-pointer"
                  title="Modifier"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                {confirmDeleteId === p.id ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="px-2.5 py-1.5 bg-[#991B1B] text-white text-xs font-semibold rounded-full cursor-pointer"
                  >
                    Confirmer
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(p.id)}
                    className="p-2 text-[#7C8591] hover:text-[#991B1B] hover:bg-[#F4F6F8] cursor-pointer"
                    title="Supprimer"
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
