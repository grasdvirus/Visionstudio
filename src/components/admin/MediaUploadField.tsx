import { useEffect, useId, useRef, useState, type DragEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Film,
  Image as ImageIcon,
  Link2,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  inferCloudinaryPosterUrl,
  isCloudinaryPlayerUrl,
  isVideoMediaUrl,
  normalizeMediaUrl,
  uploadMediaFile,
  type MediaFolder,
} from '../../services/storageService';

interface MediaUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: MediaFolder;
  helperText?: string;
  accept?: string;
  aspectClass?: string;
}

export function MediaUploadField({
  label,
  value,
  onChange,
  folder,
  helperText = 'Collez un lien direct Cloudinary (image ou vidéo MP4/WebM).',
  accept = 'image/*,video/*',
  aspectClass = 'aspect-[16/9]',
}: MediaUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [convertedNotice, setConvertedNotice] = useState(false);
  const [previewState, setPreviewState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');

  const cleanValue = normalizeMediaUrl(value);
  const isVideo = isVideoMediaUrl(cleanValue);
  const poster = isVideo ? inferCloudinaryPosterUrl(cleanValue) : undefined;
  const isCloudinary = /res\.cloudinary\.com/i.test(cleanValue);

  useEffect(() => {
    if (!cleanValue) {
      setPreviewState('idle');
      return;
    }
    if (!cleanValue.startsWith('https://') && !cleanValue.startsWith('/src/assets/')) {
      setPreviewState('error');
      return;
    }
    setPreviewState('loading');
  }, [cleanValue]);

  const handleUrlInput = (raw: string) => {
    setErrorMsg(null);
    const normalized = normalizeMediaUrl(raw);
    if (isCloudinaryPlayerUrl(raw) && normalized !== raw.trim()) {
      setConvertedNotice(true);
    } else if (!raw.trim()) {
      setConvertedNotice(false);
    }
    onChange(normalized);
  };

  const handlePasteClipboard = async () => {
    setErrorMsg(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        handleUrlInput(text);
      } else {
        setErrorMsg('Le presse-papiers est vide.');
      }
    } catch {
      setErrorMsg('Appuyez longuement ou utilisez Ctrl+V / Cmd+V dans le champ.');
    }
  };

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    setUploading(true);
    setProgress(0);
    try {
      const result = await uploadMediaFile(file, folder, (pct) => setProgress(pct));
      onChange(result.url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors du téléversement.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#111315]">{label}</span>
        {cleanValue && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              onChange('');
            }}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7C8591] hover:text-[#991B1B] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Effacer</span>
          </button>
        )}
      </div>

      {/* Primary Cloudinary / HTTPS Link Input */}
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1 min-w-0">
          <Link2 className="w-3.5 h-3.5 text-[#7C8591] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            maxLength={600}
            value={value}
            onChange={(e) => handleUrlInput(e.target.value)}
            placeholder="Collez le lien Cloudinary (https://res.cloudinary.com/...)"
            aria-label={`Lien Cloudinary ou URL directe pour ${label}`}
            className="w-full h-10 pl-8.5 pr-3 bg-white border border-[#E5E9EE] rounded-xl text-xs font-mono text-[#111315] placeholder:text-[#8A939E] focus:outline-none focus:border-[#111315]"
          />
        </div>
        <button
          type="button"
          onClick={() => void handlePasteClipboard()}
          title="Coller depuis le presse-papiers"
          className="h-10 px-3 rounded-xl bg-[#F4F6F8] border border-[#E5E9EE] text-xs font-bold text-[#111315] hover:bg-[#E5E9EE] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <ClipboardPaste className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Coller</span>
        </button>
      </div>

      <p className="text-[11px] font-bold text-[#565F6B] leading-snug">{helperText}</p>
      {convertedNotice && cleanValue && (
        <p className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-1.5 leading-snug">
          Lien lecteur Cloudinary converti automatiquement en flux vidéo MP4 direct.
        </p>
      )}

      {/* Instant Live Preview */}
      {cleanValue && (
        <div className="rounded-2xl border border-[#E5E9EE] bg-white p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#111315]">
              {isVideo ? <Film className="w-3.5 h-3.5 text-[#1D9BF0]" /> : <ImageIcon className="w-3.5 h-3.5 text-[#1D9BF0]" />}
              <span>
                {isVideo ? 'Aperçu vidéo' : 'Aperçu image'}
                {isCloudinary ? ' · Cloudinary' : ''}
              </span>
            </span>

            {previewState === 'loaded' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Valide</span>
              </span>
            )}
            {previewState === 'error' && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#991B1B]">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Lien inaccessible</span>
              </span>
            )}
          </div>

          {previewState === 'error' ? (
            <div className="rounded-xl bg-[#991B1B]/5 border border-[#991B1B]/20 p-3.5 text-xs font-bold text-[#991B1B] leading-relaxed">
              Impossible d’afficher ce média. Vérifiez que le lien commence par{' '}
              <span className="font-mono">https://</span> et qu’il pointe directement vers le fichier
              image ou vidéo (pas une page web).
            </div>
          ) : (
            <div
              className={`rounded-xl overflow-hidden border border-[#E5E9EE] bg-[#111315] ${aspectClass} max-h-60 w-full`}
            >
              {isVideo ? (
                <video
                  key={cleanValue}
                  src={cleanValue}
                  poster={poster}
                  controls
                  playsInline
                  preload="metadata"
                  onLoadedData={() => setPreviewState('loaded')}
                  onCanPlay={() => setPreviewState('loaded')}
                  onError={() => setPreviewState('error')}
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <img
                  key={cleanValue}
                  src={cleanValue}
                  alt={label}
                  referrerPolicy="no-referrer"
                  onLoad={() => setPreviewState('loaded')}
                  onError={() => setPreviewState('error')}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Optional Collapsed Upload Fallback */}
      <details className="group">
        <summary className="text-[11px] font-bold text-[#565F6B] hover:text-[#111315] cursor-pointer select-none inline-flex items-center gap-1.5 list-none">
          <Upload className="w-3 h-3" />
          <span>Ou téléverser un fichier depuis l’appareil (optionnel)</span>
        </summary>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`mt-2 rounded-xl border-2 border-dashed transition-colors p-3 ${
            dragging
              ? 'border-[#111315] bg-[#111315]/5'
              : 'border-[#D5DCE3] bg-white hover:border-[#9CA6B2]'
          }`}
        >
          <input
            id={inputId}
            ref={fileInputRef}
            type="file"
            accept={accept}
            onChange={onInputChange}
            disabled={uploading}
            className="sr-only"
          />
          <label
            htmlFor={inputId}
            className="flex items-center justify-center gap-2 py-2 cursor-pointer text-xs font-bold text-[#111315]"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>
              {uploading ? `Téléversement… ${progress} %` : 'Choisir une image ou vidéo'}
            </span>
          </label>

          {uploading && (
            <div className="mt-2 h-1.5 w-full rounded-full bg-[#E5E9EE] overflow-hidden">
              <div
                className="h-full bg-[#111315] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>
      </details>

      {errorMsg && (
        <p
          className="text-xs font-bold text-[#991B1B] bg-[#991B1B]/5 border border-[#991B1B]/20 rounded-xl px-3 py-2 leading-relaxed"
          role="alert"
        >
          {errorMsg}
        </p>
      )}
    </div>
  );
}
