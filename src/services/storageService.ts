import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from '../lib/firebase';

export type MediaFolder = 'profile' | 'links' | 'projects' | 'socials';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export function isVideoMediaUrl(url: string): boolean {
  if (!url) return false;
  return /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(url) || url.includes('#media=video');
}

export function sanitizeFileName(name: string): string {
  const parts = name.split('.');
  const ext = parts.length > 1 ? parts.pop()!.toLowerCase().replace(/[^a-z0-9]/g, '') : 'bin';
  const base = parts
    .join('-')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'media';
  return `${Date.now()}-${base}.${ext}`;
}

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);
const ALLOWED_VIDEO_TYPES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
]);

export function validateMediaFile(file: File): string | null {
  const isImage = ALLOWED_IMAGE_TYPES.has(file.type);
  const isVideo = ALLOWED_VIDEO_TYPES.has(file.type);
  if (!isImage && !isVideo) {
    return 'Format non pris en charge. Choisissez une image (JPG, PNG, WebP, GIF, AVIF) ou une vidéo (MP4, WebM, MOV, OGG).';
  }
  if (isImage && file.size > MAX_IMAGE_BYTES) {
    return 'Image trop volumineuse (maximum 10 Mo).';
  }
  if (isVideo && file.size > MAX_VIDEO_BYTES) {
    return 'Vidéo trop volumineuse (maximum 50 Mo).';
  }
  return null;
}

export async function uploadMediaFile(
  file: File,
  folder: MediaFolder,
  onProgress?: (percent: number) => void,
): Promise<{ url: string; kind: 'image' | 'video' }> {
  const validationError = validateMediaFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const safeName = sanitizeFileName(file.name);
  const storageRef = ref(storage, `portfolio/${folder}/${safeName}`);
  const isVideo = file.type.startsWith('video/');

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
      cacheControl: 'public, max-age=31536000',
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0 && onProgress) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      },
      (error: { code?: string; message?: string }) => {
        if (error.code === 'storage/unauthorized') {
          reject(
            new Error(
              'Autorisation refusée par Firebase Storage. Activez Storage et appliquez le fichier storage.rules dans la console Firebase (Storage → Rules).',
            ),
          );
          return;
        }
        if (error.code === 'storage/bucket-not-found' || error.code === 'storage/retry-limit-exceeded') {
          reject(
            new Error(
              'Firebase Storage n’est pas encore activé sur ce projet. Ouvrez Firebase Console → Storage → Get started pour activer l’hébergement des images et vidéos.',
            ),
          );
          return;
        }
        reject(
          new Error(
            error.message || 'Échec du téléversement vers Firebase Storage. Vous pouvez aussi coller une URL https:// directe.',
          ),
        );
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({ url, kind: isVideo ? 'video' : 'image' });
        } catch {
          reject(new Error('Fichier envoyé, mais impossible de récupérer son URL publique.'));
        }
      },
    );
  });
}
