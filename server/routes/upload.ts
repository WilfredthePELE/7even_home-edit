/**
 * Upload routes — file upload for property images
 */

import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { requireAuth, requireAdmin } from '../auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOADS_DIR = path.join(__dirname, '..', 'public', 'uploads');

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const router = Router();

// Multer-like simple file upload handler
function parseMultipart(req: Request): Promise<{ fields: Record<string, string>; files: any[] }> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const buffer = Buffer.concat(chunks);
      const contentType = req.headers['content-type'] || '';

      if (!contentType.includes('multipart/form-data')) {
        reject(new Error('Content-Type must be multipart/form-data'));
        return;
      }

      const boundary = '--' + contentType.split('boundary=')[1];
      const parts = buffer.toString('binary').split(boundary);

      const fields: Record<string, string> = {};
      const files: any[] = [];
      const uploadsSubDir = path.join(UPLOADS_DIR, new Date().toISOString().split('T')[0]);
      if (!fs.existsSync(uploadsSubDir)) {
        fs.mkdirSync(uploadsSubDir, { recursive: true });
      }

      for (const part of parts) {
        if (part.includes('Content-Disposition: form-data;')) {
          const nameMatch = part.match(/name="([^"]+)"/);
          const filenameMatch = part.match(/filename="([^"]+)"/);

          if (nameMatch) {
            const name = nameMatch[1];
            if (filenameMatch) {
              // This is a file
              const filename = filenameMatch[1];
              const contentTypeMatch = part.match(/Content-Type: (.+?)(?:\r\n|\r|\n)/);
              const fileContentType = contentTypeMatch ? contentTypeMatch[1].trim() : 'application/octet-stream';

              // Find the binary start (after headers + double newline)
              const headerEnd = part.indexOf('\r\n\r\n');
              const fileData = headerEnd !== -1
                ? Buffer.from(part.slice(headerEnd + 4).replace(/\r\n--$/, '').replace(/--$/, ''), 'binary')
                : Buffer.alloc(0);

              const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${filename}`;
              const filePath = path.join(uploadsSubDir, uniqueName);

              // Reject files > 10MB
              if (fileData.length > 10 * 1024 * 1024) {
                reject(new Error('File too large (max 10MB)'));
                return;
              }

              // Only allow image types
              const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
              if (!allowedTypes.includes(fileContentType) && !filename.match(/\.(jpg|jpeg|png|webp|gif|avif)$/i)) {
                reject(new Error('Only image files are allowed (jpg, png, webp, gif, avif)'));
                return;
              }

              fs.writeFileSync(filePath, fileData);
              files.push({
                fieldname: name,
                originalname: filename,
                mimetype: fileContentType,
                size: fileData.length,
                path: filePath,
                url: `/uploads/${path.basename(uploadsSubDir)}/${uniqueName}`,
              });
            } else {
              // This is a regular field
              const valueMatch = part.match(/\r\n\r\n([\s\S]*?)(?:\r\n)?$/);
              if (valueMatch) {
                fields[name] = valueMatch[1].trim();
              }
            }
          }
        }
      }

      resolve({ fields, files });
    });
    req.on('error', reject);
  });
}

// POST /api/upload — admin only, upload images
router.post('/', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const { fields, files } = await parseMultipart(req);

    if (files.length === 0) {
      res.status(400).json({ error: 'No files uploaded' });
      return;
    }

    const urls = files.map((f: any) => f.url);
    res.json({ urls, files: files.map((f: any) => ({ url: f.url, name: f.originalname, size: f.size })) });
  } catch (err: any) {
    console.error('Upload error:', err);
    res.status(400).json({ error: err.message || 'Upload failed' });
  }
});

export default router;
