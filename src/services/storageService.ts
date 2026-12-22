import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import { storage } from '../lib/firebase';

export type MediaFolder = 'profile' | 'links' | 'projects' | 'socials' | 'ads';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

export function isCloudinaryPlayerUrl(raw: string): boolean {
  if (!raw) return false;
  return /player\.cloudinary\.com\/embed/i.test(raw);
}

function convertCloudinaryPlayerToDirectUrl(urlStr: string): string | null {
  try {
    const parsed = new URL(urlStr);
    if (!/(^|\.)player\.cloudinary\.com$/i.test(parsed.hostname)) {
      return null;
    }
    const cloudName = (parsed.searchParams.get('cloud_name') || '').trim();
    const rawPublicId = (parsed.searchParams.get('public_id') || '').trim();
    if (!/^[a-zA-Z0-9_-]{2,80}$/.test(cloudName) || !rawPublicId) {
      return null;
    }
    // Decode URL-encoded slashes like samples%2Fcld-sample-video safely
    let decodedId = rawPublicId;
    try {
      decodedId = decodeURIComponent(rawPublicId);
    } catch {
      decodedId = rawPublicId;
    }
    const cleanSegments = decodedId
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .filter(Boolean)
      .map((seg) => encodeURIComponent(seg));
    if (cleanSegments.length === 0) return null;

    const resourceType =
      parsed.searchParams.get('resource_type') === 'image' ? 'image' : 'video';
    const rawVersion = (parsed.searchParams.get('version') || '').replace(/[^0-9]/g, '');
    const versionPart = rawVersion ? `v${rawVersion}/` : '';

    let assetPath = cleanSegments.join('/');
    if (resourceType === 'video' && !/\.(mp4|webm|mov|m4v|ogg|ogv)$/i.test(assetPath)) {
      assetPath = `${assetPath}.mp4`;
    }

    return `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${versionPart}${assetPath}`;
  } catch {
    return null;
  }
}

export function normalizeMediaUrl(raw: string): string {
  if (!raw) return '';
  let value = raw.trim();
  // Safely extract src URL if a user pasted an HTML <img>/<video>/<source>/<iframe> embed snippet
  const srcMatch = value.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
  if (srcMatch?.[1]) {
    value = srcMatch[1].trim();
  }
  // Convert Cloudinary HTML player embed URLs into direct playable res.cloudinary.com MP4 URLs
  if (/^https?:\/\/player\.cloudinary\.com\//i.test(value)) {
    const direct = convertCloudinaryPlayerToDirectUrl(value);
    if (direct) {
      value = direct;
    }
  }
  // Upgrade plain http Cloudinary links to https for security & mixed-content compatibility
  if (/^http:\/\/res\.cloudinary\.com\//i.test(value)) {
    value = value.replace(/^http:\/\//i, 'https://');
  }
  return value.slice(0, 600);
}

export function isVideoMediaUrl(url: string): boolean {
  const clean = normalizeMediaUrl(url);
  if (!clean) return false;
  if (clean.includes('#media=video')) return true;
  if (/\.(mp4|webm|mov|m4v|ogg|ogv)(\?|#|$)/i.test(clean)) return true;
  // Cloudinary video delivery URLs (even without extension, unless explicitly an image thumbnail)
  if (/res\.cloudinary\.com\/[^/]+\/video\//i.test(clean)) {
    if (/\.(jpg|jpeg|png|webp|gif|avif)(\?|#|$)/i.test(clean)) {
      return false;
    }
    return true;
  }
  return false;
}

export function inferCloudinaryPosterUrl(url: string): string | undefined {
  const clean = normalizeMediaUrl(url);
  if (!clean || !/res\.cloudinary\.com\/[^/]+\/video\//i.test(clean)) return undefined;
  const withoutHash = clean.split('#')[0];
  const [base, query] = withoutHash.split('?');
  if (/\.(mp4|webm|mov|m4v|ogg|ogv)$/i.test(base)) {
    const jpgBase = base.replace(/\.(mp4|webm|mov|m4v|ogg|ogv)$/i, '.jpg');
    return query ? `${jpgBase}?${query}` : jpgBase;
  }
  return undefined;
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
