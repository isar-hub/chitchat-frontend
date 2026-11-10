import { auth } from './firebase';

const MAX_VIDEO_BYTES = 30 * 1024 * 1024;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

interface UploadSignature {
  timestamp: number;
  folder: string;
  allowed_formats: string;
  signature: string;
  apiKey: string;
  cloudName: string;
}

async function errorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json();
    return body?.error?.message || body?.error || fallback;
  } catch {
    return fallback;
  }
}

/**
 * Uploads straight from the browser to Cloudinary using a short-lived signature
 * from our backend (which pins the folder and allowed formats). The file never
 * passes through our server.
 */
export async function uploadToCloudinary(
  file: File,
): Promise<{ url: string; publicId: string; type: 'image' | 'video' }> {
  const isVideo = file.type.startsWith('video/');
  if (!isVideo && !file.type.startsWith('image/')) throw new Error('Only images and videos can be sent.');
  const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (file.size > maxBytes) {
    throw new Error(`File too large — max ${maxBytes / (1024 * 1024)} MB for ${isVideo ? 'videos' : 'images'}.`);
  }

  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('You must be signed in to upload media.');

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
  const signRes = await fetch(`${apiUrl}/media/sign`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!signRes.ok) throw new Error(await errorMessage(signRes, `Upload failed (${signRes.status})`));
  const sig: UploadSignature = await signRes.json();

  const resourceType = isVideo ? 'video' : 'image';
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', String(sig.timestamp));
  form.append('folder', sig.folder);
  form.append('allowed_formats', sig.allowed_formats);
  form.append('signature', sig.signature);

  const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/${resourceType}/upload`, {
    method: 'POST',
    body: form,
  });
  if (!uploadRes.ok) throw new Error(await errorMessage(uploadRes, `Upload failed (${uploadRes.status})`));
  const result = await uploadRes.json();

  // Trim videos to the first 30 s via a Cloudinary delivery transformation.
  const url: string = isVideo
    ? result.secure_url.replace('/upload/', '/upload/so_0,eo_30/')
    : result.secure_url;

  return { url, publicId: result.public_id, type: resourceType };
}
