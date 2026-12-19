import { useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { deleteSubscriber } from '../../services/portfolioService';
import type { NewsletterSubscriber } from '../../types';

interface AdminNewsletterTabProps {
  subscribers: NewsletterSubscriber[];
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}

function formatDate(raw: NewsletterSubscriber['createdAt']): string {
  if (!raw) return '—';
  let date: Date | null = null;
  if (raw instanceof Date) {
    date = raw;
  } else if (typeof raw === 'object' && 'seconds' in raw) {
    date = new Date(raw.seconds * 1000);
  }
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function AdminNewsletterTab({
  subscribers,
  onChanged,
  onNotify,
}: AdminNewsletterTabProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleExportCsv = () => {
    const header = 'email,date,source\n';
    const rows = subscribers
      .map((s) => `"${s.email.replace(/"/g, '""')}","${formatDate(s.createdAt)}","${s.source}"`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `abonnes-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Export CSV téléchargé.');
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteSubscriber(id);
      setConfirmDeleteId(null);
      onNotify('Abonné retiré.');
      await onChanged();
    } catch {
      onNotify('Impossible de supprimer cet abonné.');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl font-medium text-[#111315]">
            Inscrits à la newsletter
          </h2>
          <p className="text-sm text-[#7C8591] mt-1 tabular-nums">
            {subscribers.length} {subscribers.length > 1 ? 'adresses enregistrées' : 'adresse enregistrée'} (données privées accessibles uniquement à l’administrateur).
          </p>
        </div>
        {subscribers.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E5E9EE] bg-white text-[#111315] text-xs font-semibold rounded-full hover:bg-[#111315] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Exporter CSV</span>
          </button>
        )}
      </div>

      {subscribers.length === 0 ? (
        <div className="border border-dashed border-[#E5E9EE] p-10 text-center">
          <p className="text-sm text-[#7C8591]">
            Aucune inscription enregistrée pour le moment.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border-y border-[#E5E9EE]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E5E9EE] text-xs font-mono text-[#7C8591]">
              <tr>
                <th className="py-3 pr-4 font-normal">Email</th>
                <th className="py-3 px-4 font-normal">Date</th>
                <th className="py-3 pl-4 font-normal text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E9EE]">
              {subscribers.map((s) => (
                <tr key={s.id}>
                  <td className="py-3.5 pr-4 font-mono text-xs sm:text-sm text-[#111315]">
                    {s.email}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-[#7C8591] tabular-nums whitespace-nowrap">
                    {formatDate(s.createdAt)}
                  </td>
                  <td className="py-3.5 pl-4 text-right">
                    {confirmDeleteId === s.id ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(s.id)}
                        className="px-2.5 py-1 bg-[#991B1B] text-white text-xs font-semibold rounded-full cursor-pointer"
                      >
                        Confirmer
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(s.id)}
                        className="p-1.5 text-[#7C8591] hover:text-[#991B1B] cursor-pointer"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
