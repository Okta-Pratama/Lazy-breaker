import {
  BlbFormatError,
  decodeBlb,
  encodeBlb,
  exportFileName,
  isTemplateId,
  type Scene,
} from '@lazy-breaker/core';
import { BLB_MIME, type Repository, type WhiteboardSaver } from '@lazy-breaker/db';
import type { ExportFile } from '@lazy-breaker/platform';
import { createWhiteboard } from './actions';
import type { WhiteboardRow } from './hooks';

export type ExportFormat = 'png' | 'svg' | 'blb' | 'excalidraw';

const EXCALIDRAW_MIME = 'application/vnd.excalidraw+json';

/** Gambar dibuat oleh Excalidraw (editor), file papan dibuat dari scene. */
export interface ImageRenderer {
  png(): Promise<Blob>;
  svg(): Promise<string>;
}

/**
 * Isi file ekspor. `.blb` dan `.excalidraw` sama-sama JSON Excalidraw lengkap dengan gambar
 * (dataURL); kunci `lazyBreaker` di dalamnya diabaikan oleh excalidraw.com.
 */
export async function buildExport(
  format: ExportFormat,
  scene: Scene,
  meta: { title: string; template: string | null },
  render: ImageRenderer,
  untitled: string,
): Promise<ExportFile> {
  const name = exportFileName(meta.title, format, untitled);
  switch (format) {
    case 'png':
      return { name, mimeType: 'image/png', data: await render.png() };
    case 'svg':
      return {
        name,
        mimeType: 'image/svg+xml',
        data: new Blob([await render.svg()], { type: 'image/svg+xml' }),
      };
    case 'blb':
    case 'excalidraw': {
      const mimeType = format === 'blb' ? BLB_MIME : EXCALIDRAW_MIME;
      return { name, mimeType, data: new Blob([encodeBlb(scene, meta)], { type: mimeType }) };
    }
  }
}

/** Batas file impor; sama dengan batas file buku agar tidak membebani perangkat. */
export const IMPORT_MAX_BYTES = 50 * 1024 * 1024;

export type ImportError = 'invalid' | 'newerVersion' | 'tooLarge';

export class WhiteboardImportError extends Error {
  constructor(readonly reason: ImportError) {
    super(reason);
    this.name = 'WhiteboardImportError';
  }
}

/**
 * Impor `.blb`/`.excalidraw` sebagai papan baru di Ruang Pribadi. Isinya masuk sebagai draf,
 * jadi papan langsung bisa dibuka offline dan terkirim ke server seperti coretan biasa.
 */
export async function importWhiteboard(
  repo: Repository<'whiteboards'>,
  saver: WhiteboardSaver,
  input: { file: File; spaceId: string; untitled: string },
): Promise<WhiteboardRow> {
  if (input.file.size > IMPORT_MAX_BYTES) throw new WhiteboardImportError('tooLarge');
  let decoded: ReturnType<typeof decodeBlb>;
  try {
    decoded = decodeBlb(await input.file.text());
  } catch (error) {
    if (error instanceof BlbFormatError) {
      throw new WhiteboardImportError(error.code === 'newer-version' ? 'newerVersion' : 'invalid');
    }
    throw error;
  }
  const fromName = input.file.name.replace(/\.[^.]+$/, '').trim();
  const title = decoded.meta?.title.trim() || fromName || input.untitled;
  const template = decoded.meta?.template;
  const row = await createWhiteboard(repo, {
    title,
    template: isTemplateId(template) ? template : 'blank',
    spaceId: input.spaceId,
  });
  await saver.saveDraft(row.id, decoded.scene);
  return row;
}
