import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';
import { env, hasCloudinary } from '../../config/env.js';
import { UPLOAD_POLICY } from '../../config/constants.js';
import { db } from '../../database/index.js';
import { validationError } from '../../utils/errors.js';
import { logError } from '../../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '../../../uploads');

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

export function detectImageMagicBytes(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

export function createSignedUploadParams(productId) {
  const folder = `${UPLOAD_POLICY.cloudinaryFolderPrefix}/${productId}`;
  const publicId = `img-${crypto.randomUUID()}`;
  const timestamp = Math.floor(Date.now() / 1000);

  if (!hasCloudinary) {
    return {
      mode: 'local',
      upload_url: '/api/v1/admin/uploads/local',
      folder,
      public_id: `${folder}/${publicId}`,
      max_file_size: UPLOAD_POLICY.maxFileSizeBytes,
      allowed_mime_types: UPLOAD_POLICY.allowedMimeTypes,
    };
  }

  const paramsToSign = {
    folder,
    public_id: publicId,
    timestamp,
  };
  const signature = cloudinary.utils.api_sign_request(paramsToSign, env.cloudinary.apiSecret);

  return {
    mode: 'cloudinary',
    upload_url: `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/image/upload`,
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    timestamp,
    signature,
    folder,
    public_id: publicId,
    max_file_size: UPLOAD_POLICY.maxFileSizeBytes,
    allowed_mime_types: UPLOAD_POLICY.allowedMimeTypes,
  };
}

export async function saveLocalUploadedImage({ productId, buffer }) {
  const detected = detectImageMagicBytes(buffer);
  if (!detected || !UPLOAD_POLICY.allowedMimeTypes.includes(detected.mime)) {
    throw validationError('Unsupported or invalid image file. Only JPEG, PNG, and WebP are allowed.', {
      file: 'Upload a valid JPEG, PNG, or WebP image.',
    });
  }
  if (buffer.length > UPLOAD_POLICY.maxFileSizeBytes) {
    throw validationError('Image file exceeds the 8 MB maximum limit.', {
      file: 'Maximum image size is 8 MB.',
    });
  }

  const filename = `${crypto.randomUUID()}.${detected.ext}`;
  const relPath = path.posix.join('products', productId, filename);
  const absPath = path.join(LOCAL_UPLOADS_DIR, 'products', productId, filename);

  await fs.mkdir(path.dirname(absPath), { recursive: true });
  await fs.writeFile(absPath, buffer);

  return {
    cloudinary_public_id: `local/${relPath}`,
    image_url: `/uploads/${relPath}`,
  };
}

export async function deleteRemoteOrLocalAsset(publicId) {
  if (!publicId || publicId.startsWith('seed/')) {
    return { ok: true, skipped: true };
  }

  if (publicId.startsWith('local/')) {
    const rel = publicId.slice('local/'.length);
    const absPath = path.resolve(LOCAL_UPLOADS_DIR, rel);
    if (!absPath.startsWith(LOCAL_UPLOADS_DIR)) {
      return { ok: false, error: 'Invalid local upload path' };
    }
    try {
      await fs.unlink(absPath);
    } catch (err) {
      if (err.code !== 'ENOENT') {
        logError('Failed deleting local uploaded asset', { publicId, message: err.message });
        await db.enqueueCloudinaryCleanup(publicId, err.message);
        return { ok: false, error: err.message };
      }
    }
    return { ok: true };
  }

  if (!hasCloudinary) {
    await db.enqueueCloudinaryCleanup(publicId, 'Cloudinary credentials not configured during delete.');
    return { ok: false, error: 'Cloudinary not configured' };
  }

  // Retry up to 2 times for transient network failures, otherwise queue for cleanup
  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const res = await cloudinary.uploader.destroy(publicId, { invalidate: true });
      if (res?.result === 'ok' || res?.result === 'not found') {
        return { ok: true };
      }
      lastError = new Error(`Cloudinary destroy returned: ${res?.result || 'unknown'}`);
    } catch (err) {
      lastError = err;
    }
  }

  logError('Cloudinary asset deletion failed; queued for cleanup', {
    publicId,
    message: lastError?.message,
  });
  await db.enqueueCloudinaryCleanup(publicId, lastError?.message || 'Unknown Cloudinary error');
  return { ok: false, error: lastError?.message };
}
