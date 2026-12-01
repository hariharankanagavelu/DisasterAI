import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import exifr from 'exifr';
import { ALLOWED_IMAGE_MIME_TYPES, AppError, isValidCoordinatePair } from './validation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TMP_DIR = path.resolve(__dirname, '../tmp');

if (!fs.existsSync(TMP_DIR)) {
  fs.mkdirSync(TMP_DIR, { recursive: true });
}

const maxUploadMb = Number(process.env.MAX_UPLOAD_MB) || 10;

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    if (!fs.existsSync(TMP_DIR)) {
      fs.mkdirSync(TMP_DIR, { recursive: true });
    }
    cb(null, TMP_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.img';
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.img';
    const uniqueName = `upload-${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`;
    cb(null, uniqueName);
  },
});

export const uploadImageMiddleware = multer({
  storage,
  limits: {
    fileSize: maxUploadMb * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype?.toLowerCase())) {
      cb(
        new AppError(
          'Unsupported file format. Please upload a JPG, JPEG, PNG, or WebP image.',
          400,
          'UNSUPPORTED_IMAGE_TYPE'
        )
      );
      return;
    }
    cb(null, true);
  },
});

export async function readImageAsBase64AndExif(filePath, mimeType) {
  const buffer = await fs.promises.readFile(filePath);
  const base64 = buffer.toString('base64');

  let exifCoordinates = null;
  try {
    const gps = await exifr.gps(buffer);
    if (gps && isValidCoordinatePair(gps.latitude, gps.longitude)) {
      exifCoordinates = {
        latitude: Number(gps.latitude.toFixed(6)),
        longitude: Number(gps.longitude.toFixed(6)),
      };
    }
  } catch {
    // Non-EXIF images (e.g. PNG/WebP or stripped JPEGs) simply have no EXIF GPS data.
    exifCoordinates = null;
  }

  return {
    base64,
    mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
    sizeBytes: buffer.length,
    exifCoordinates,
  };
}

export async function safeRemoveFile(filePath) {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch {
    // Ignore cleanup errors for already-removed temp files
  }
}
