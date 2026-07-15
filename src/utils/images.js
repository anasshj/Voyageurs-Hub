import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const maxImageBytes = 5 * 1024 * 1024;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, '..', '..', 'uploads', 'trips');

export async function saveTripImage(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith('data:image/')) {
    return imageUrl;
  }

  const match = imageUrl.match(/^data:(image\/(?:png|jpe?g|webp));base64,(.+)$/);
  if (!match) {
    throw new Error('Image invalide. Formats acceptes: PNG, JPG ou WEBP.');
  }

  const extension = match[1].split('/')[1].replace('jpeg', 'jpg');
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > maxImageBytes) {
    throw new Error("L'image doit faire moins de 5 Mo.");
  }

  await fs.mkdir(uploadsDir, { recursive: true });
  const fileName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${extension}`;
  await fs.writeFile(path.join(uploadsDir, fileName), buffer);
  return `/uploads/trips/${fileName}`;
}

export async function deleteLocalTripImage(imageUrl) {
  if (!imageUrl?.startsWith('/uploads/trips/')) return;
  const fileName = path.basename(imageUrl);
  try {
    await fs.unlink(path.join(uploadsDir, fileName));
  } catch {
    // The database record should not fail because an old file is already gone.
  }
}
