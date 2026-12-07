import { BadRequestException } from '@nestjs/common';
import { existsSync, mkdirSync, unlinkSync, copyFileSync, readdirSync } from 'fs';
import { extname, join, resolve } from 'path';
import type { UploadedFileDto } from './uploaded-file.dto.js';

export const UPLOADS_DIR = resolve(process.cwd(), 'uploads');
export const DEFAULTS_DIR = join(UPLOADS_DIR, 'defaults');
export const ASSETS_DEFAULTS_DIR = resolve(process.cwd(), 'src', 'commons', 'assets', 'defaults');

export function ensureUploadsDirs(): void {
  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!existsSync(DEFAULTS_DIR)) {
    mkdirSync(DEFAULTS_DIR, { recursive: true });
  }

  if (existsSync(ASSETS_DEFAULTS_DIR)) {
    const files = readdirSync(ASSETS_DEFAULTS_DIR);
    for (const file of files) {
      const dest = join(DEFAULTS_DIR, file);
      if (!existsSync(dest)) {
        copyFileSync(join(ASSETS_DEFAULTS_DIR, file), dest);
      }
    }
  }
}

export const imageFileFilter = (
  _req: unknown,
  file: UploadedFileDto,
  callback: (error: Error | null, acceptFile: boolean) => void,
) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedMimeTypes.includes(file.mimetype)) {
    return callback(
      new BadRequestException('Apenas imagens nos formatos JPEG, PNG ou WEBP são permitidas.'),
      false,
    );
  }
  callback(null, true);
};

export function deletePhysicalPhoto(fotoUrl?: string | null): void {
  if (!fotoUrl) return;

  if (fotoUrl.startsWith('/uploads/defaults/')) {
    return;
  }

  try {
    const relativePath = fotoUrl.startsWith('/uploads/')
      ? fotoUrl.replace('/uploads/', '')
      : fotoUrl;
    const fullPath = join(UPLOADS_DIR, relativePath);

    if (existsSync(fullPath)) {
      unlinkSync(fullPath);
    }
  } catch (err) {
    console.error(`Erro ao apagar arquivo físico ${fotoUrl}:`, err);
  }
}

export function generatePhotoFilename(prefix: string, entityId: string, originalName: string): string {
  const ext = extname(originalName).toLowerCase() || '.jpg';
  const timestamp = Date.now();
  return `${prefix}_${entityId}_${timestamp}${ext}`;
}
