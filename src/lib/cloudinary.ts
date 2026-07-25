import { auth } from './firebase';

export async function uploadToCloudinary(
  file: File,
): Promise<{ url: string; publicId: string; type: 'image' | 'video' }> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('You must be signed in to upload media.');

  const formData = new FormData();
  formData.append('file', file);

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
  const response = await fetch(`${apiUrl}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!response.ok) {
    let message = `Upload failed (${response.status})`;
    try {
      const body = await response.json();
      if (body.error) message = body.error;
    } catch { /* ignore */ }
    throw new Error(message);
  }

  return response.json();
}
