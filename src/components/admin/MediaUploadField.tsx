import { useId, useRef, useState, type DragEvent } from 'react';
import { Film, Image as ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';
import {
  isVideoMediaUrl,
  uploadMediaFile,
  type MediaFolder,
} from '../../services/storageService';
import { SmartImage } from '../SmartImage';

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
  helperText = 'Image (max 10 Mo) ou vidéo (max 50 Mo) depuis votre téléphone ou ordinateur.',
  accept = 'image/*,video/*',
  aspectClass = 'aspect-[16/9]',
}: MediaUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const isVideo = isVideoMediaUrl(value);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#111315]">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7C8591] hover:text-[#991B1B] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Retirer</span>
          </button>
        )}
      </div>

      {/* Drag & drop / tap-to-upload zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`rounded-2xl border-2 border-dashed transition-colors p-4 ${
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

        {value ? (
          <div className="space-y-3">
            <div className={`rounded-xl overflow-hidden border border-[#E5E9EE] bg-[#F4F6F8] ${aspectClass} max-h-56 w-full`}>
              <SmartImage
                src={value}
                alt={label}
                interactiveVideo={isVideo}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#565F6B]">
                {isVideo ? <Film className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
                <span>{isVideo ? 'Vidéo prête' : 'Image prête'}</span>
              </span>

              <label
                htmlFor={inputId}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] text-xs font-semibold text-[#111315] hover:bg-[#111315] hover:text-white transition-colors cursor-pointer"
              >
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{uploading ? `${progress} %` : 'Remplacer'}</span>
              </label>
            </div>
          </div>
        ) : (
          <label
            htmlFor={inputId}
            className="flex flex-col items-center justify-center text-center py-5 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-[#F4F6F8] border border-[#E5E9EE] flex items-center justify-center text-[#111315] mb-3">
              {uploading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>
            <p className="text-sm font-semibold text-[#111315]">
              {uploading
                ? `Téléversement en cours… ${progress} %`
                : 'Téléverser une image ou une vidéo'}
            </p>
            <p className="text-xs text-[#7C8591] mt-1 max-w-sm">
              {helperText}
            </p>
          </label>
        )}

        {uploading && (
          <div className="mt-3 h-1.5 w-full rounded-full bg-[#E5E9EE] overflow-hidden">
            <div
              className="h-full bg-[#111315] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>

      {errorMsg && (
        <p className="text-xs text-[#991B1B] bg-[#991B1B]/5 border border-[#991B1B]/20 rounded-xl px-3 py-2 leading-relaxed" role="alert">
          {errorMsg}
        </p>
      )}

      {/* Optional direct HTTPS URL fallback */}
      <input
        type="text"
        maxLength={600}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ou collez une URL directe https:// (image ou vidéo MP4)"
        aria-label={`URL directe pour ${label}`}
        className="w-full px-3.5 py-2 bg-white border border-[#E5E9EE] rounded-xl text-xs font-mono text-[#111315] placeholder:text-[#8A939E] focus:outline-none focus:border-[#111315]"
      />
    </div>
  );
}
