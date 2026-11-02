// FEATURE 6 + FEATURE 9: local disk storage for identity photos and violation snapshots.
// Files are saved under server/uploads and served at /uploads/... (not as Postgres BLOBs).
// Swap destination() to S3/Cloudinary later without changing the mediaUrl column.

import fs from "fs";
import path from "path";
import multer from "multer";

export const UPLOAD_ROOT = path.join(process.cwd(), "uploads");

export function ensureUploadDirs(): void {
  for (const sub of ["identity", "evidence"]) {
    fs.mkdirSync(path.join(UPLOAD_ROOT, sub), { recursive: true });
  }
}

const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    const folder = file.fieldname === "photo" ? "identity" : "evidence";
    const dest = path.join(UPLOAD_ROOT, folder);
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    const safeExt = [".jpg", ".jpeg", ".png", ".webp"].includes(ext) ? ext : ".jpg";
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${safeExt}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.mimetype)) {
      cb(new Error("Only JPEG, PNG, or WebP images are allowed"));
      return;
    }
    cb(null, true);
  },
});

export function publicUploadUrl(folder: "identity" | "evidence", filename: string): string {
  return `/uploads/${folder}/${filename}`;
}

export function uploadErrorHandler(err: any, _req: any, res: any, next: any): void {
  if (err) {
    const message = err.message || "File upload failed";
    res.status(400).json({ error: message });
    return;
  }
  next();
}
