import {
  newId,
  positionBetween,
  type Cover,
  type PageBox,
  type PageBoxes,
} from '@lazy-breaker/core';
import type { LazyBreakerDb, NotebookFileStorage, Repository } from '@lazy-breaker/db';
import type { TFunction } from 'i18next';
import type { PageRow } from './book-session';
import { readPages, type NotebookRow } from './hooks';
import { keepImage, readImage } from './images';
import { starterBoxes, type NotebookTemplate } from './templates';

export const TITLE_MAX = 120;

export const freshId = () => newId(Date.now());

export interface NotebookInput {
  title: string;
  template: NotebookTemplate;
  cover: Cover;
  linked_event_id: string | null;
  linked_meeting_id: string | null;
}
interface Repos {
  notebooks: Repository<'notebooks'>;
  pages: Repository<'notebook_pages'>;
}

export async function createNotebook(
  repos: Repos,
  spaceId: string,
  input: NotebookInput,
  device: string,
  t: TFunction,
): Promise<NotebookRow> {
  const book = await repos.notebooks.create({ space_id: spaceId, ...input });
  await addPage(repos.pages, book, null, null, starterBoxes(input.template, true, device, t));
  return book;
}

/** Sisipkan halaman di antara dua halaman. */
export function addPage(
  repo: Repository<'notebook_pages'>,
  book: Pick<NotebookRow, 'id' | 'space_id'>,
  before: Pick<PageRow, 'position'> | null,
  after: Pick<PageRow, 'position'> | null,
  boxes: PageBoxes = {},
  fields: Partial<Pick<PageRow, 'title' | 'chapter' | 'plain_text'>> = {},
): Promise<PageRow> {
  return repo.create({
    space_id: book.space_id,
    notebook_id: book.id,
    chapter: null,
    title: null,
    plain_text: '',
    ...fields,
    position: positionBetween(before?.position ?? null, after?.position ?? null),
    content: { boxes },
  });
}

/** Salin buku ke ruang lain. Papan tulis sisipan tidak ikut karena tetap milik ruang asalnya. */
export async function copyNotebook(
  { db, files, notebooks, pages }: Repos & { db: LazyBreakerDb; files: NotebookFileStorage },
  source: NotebookRow,
  spaceId: string,
): Promise<NotebookRow> {
  const originals = await readPages(db, source.id);
  const target = {
    id: freshId(),
    space_id: spaceId,
  };
  // Gambarnya dulu: bila salah satunya tidak bisa diambil, tidak ada buku setengah jadi.
  const contents: Record<string, PageBox>[] = [];
  for (const page of originals) {
    const boxes: Record<string, PageBox> = {};
    for (const [id, box] of Object.entries(page.content.boxes)) {
      if (box.deleted || box.kind === 'board') continue;
      boxes[id] = box;
      if (box.kind === 'image' && typeof box.path === 'string') {
        const blob = await readImage(db, files, source.id, box.path);
        boxes[id] = { ...box, path: await keepImage(db, target, blob) };
      }
    }
    contents.push(boxes);
  }
  const copy = await notebooks.create(
    {
      space_id: spaceId,
      title: source.title,
      template: source.template,
      cover: source.cover,
      linked_event_id: null,
      linked_meeting_id: null,
    },
    { id: target.id },
  );
  for (const [i, page] of originals.entries()) {
    await pages.create({
      space_id: spaceId,
      notebook_id: copy.id,
      chapter: page.chapter,
      title: page.title,
      position: page.position,
      content: { boxes: contents[i] ?? {} },
      plain_text: page.plain_text,
    });
  }
  return copy;
}
