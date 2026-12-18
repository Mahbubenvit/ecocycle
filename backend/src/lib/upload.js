import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { config, hasCloudinary } from '../config.js';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_BYTES = 5 * 1024 * 1024;

if (hasCloudinary()) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
}

/** Uploads to Cloudinary; falls back to local disk (development only) when Cloudinary is not configured. */
export async function storeImage(buffer, mimetype, folder) {
  if (hasCloudinary()) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: `ecocycle/${folder}`, resource_type: 'image' },
        (err, res) => (err ? reject(err) : resolve(res))
      );
      stream.end(buffer);
    });
    return { url: result.secure_url, publicId: result.public_id, provider: 'cloudinary' };
  }
  if (config.isProd) {
    const e = new Error('Image storage is not configured on the server');
    e.status = 503;
    throw e;
  }
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const ext = mimetype === 'image/png' ? 'png' : mimetype === 'image/webp' ? 'webp' : 'jpg';
  const name = `${folder}-${Date.now()}-${crypto.randomBytes(5).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buffer);
  return { url: `${config.publicApiUrl}/uploads/${name}`, publicId: name, provider: 'local' };
}
