import { newId, type RowOf } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Button } from '@lazy-breaker/ui';
import { File as FileIcon, Link2, Paperclip, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { useUndoable } from '@/shared/use-undoable';
import { fileSize, linkFrom, MAX_FILE_BYTES } from '../lib/attachments';
import { isImageFile, useAttachmentImage } from '../lib/card-files';
import { AddRow } from './AddRow';

type Attachment = RowOf<'card_attachments'>;

/**
 * Berkas dan tautan sebuah tugas. Langsung tersimpan begitu dipilih, tidak menunggu lembarnya
 * ditutup: berkasnya sudah terkirim ke server saat itu juga.
 */
export function CardAttachments({
  card,
  readOnly,
}: {
  card: Pick<RowOf<'cards'>, 'id' | 'space_id'>;
  readOnly: boolean;
}) {
  const { t } = useTranslation();
  const { db, engine, cardFiles } = useData();
  const repo = useRepository('card_attachments');
  const undoable = useUndoable();
  const picker = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<'size' | 'send' | 'link' | null>(null);
  const items = useLiveRows(
    async () =>
      (await db.rows('card_attachments').where('card_id').equals(card.id).toArray())
        .filter((a) => a.deleted_at === null)
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [db, card.id],
  );
  if (!items || (readOnly && items.length === 0)) return null;

  const base = { space_id: card.space_id, card_id: card.id };
  const addFiles = async (files: File[]) => {
    if (!repo || files.length === 0) return;
    setProblem(null);
    if (files.some((f) => f.size > MAX_FILE_BYTES)) {
      setProblem('size');
      return;
    }
    setBusy(true);
    try {
      // Server menolak berkas yang tugasnya belum sampai di sana.
      await engine.syncNow();
      for (const file of files) {
        const path = `${card.space_id}/${card.id}/${newId(Date.now())}`;
        await cardFiles.upload(path, file);
        await repo.create({
          ...base,
          name: file.name.slice(0, 200) || t('focus.card.files.untitled'),
          url: null,
          file_path: path,
          mime_type: file.type.slice(0, 150) || null,
          size_bytes: file.size,
        });
      }
      void engine.syncNow();
    } catch (error) {
      console.error('Lampiran gagal dikirim', error);
      setProblem('send');
    } finally {
      setBusy(false);
    }
  };
  const addLink = async () => {
    if (link.trim() === '') return;
    const found = linkFrom(link);
    setProblem(found ? null : 'link');
    if (!found || !repo) return;
    await repo.create({ ...base, ...found, file_path: null, mime_type: null, size_bytes: null });
    setLink('');
  };

  return (
    <section aria-labelledby="card-files" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <h3 id="card-files" className="text-sm font-medium">
          {t('focus.card.files.title')}
        </h3>
        {readOnly ? null : (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => picker.current?.click()}
          >
            <Paperclip aria-hidden="true" strokeWidth={1.75} />
            {t(busy ? 'focus.card.files.sending' : 'focus.card.files.pick')}
          </Button>
        )}
      </div>
      {items.length > 0 ? (
        <ul aria-labelledby="card-files" className="flex flex-col gap-2">
          {items.map((item) => (
            <AttachmentRow
              key={item.id}
              item={item}
              onRemove={
                readOnly || !repo
                  ? undefined
                  : () =>
                      void undoable(item.name, ['card_attachments'], () => repo.softDelete(item.id))
              }
            />
          ))}
        </ul>
      ) : null}
      {readOnly ? null : (
        <>
          <AddRow
            label={t('focus.card.files.link')}
            placeholder={t('focus.card.files.linkExample')}
            value={link}
            maxLength={2000}
            onChange={setLink}
            onAdd={() => void addLink()}
          />
          <input
            ref={picker}
            type="file"
            multiple
            hidden
            aria-label={t('focus.card.files.pick')}
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              // Berkas yang sama boleh dipilih lagi sesudah gagal.
              e.target.value = '';
              void addFiles(files);
            }}
          />
        </>
      )}
      {problem ? (
        <p role="alert" className="text-sm text-destructive">
          {t(`focus.card.files.errors.${problem}`)}
        </p>
      ) : null}
    </section>
  );
}

function AttachmentRow({
  item,
  onRemove,
}: {
  item: Attachment;
  onRemove: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const { cardFiles } = useData();
  const platform = usePlatform();
  const [failed, setFailed] = useState(false);
  const path = item.file_path;
  const preview = useAttachmentImage(isImageFile(item) ? item.file_path : null);

  const save = async () => {
    if (!path) return;
    setFailed(false);
    try {
      const blob = await cardFiles.download(path);
      await platform.fileExport.save({
        name: item.name,
        mimeType: item.mime_type ?? 'application/octet-stream',
        data: blob,
      });
    } catch (error) {
      console.error('Lampiran gagal dibuka', error);
      setFailed(true);
    }
  };

  const body = (
    <>
      <span className="grid h-11 w-14 shrink-0 place-items-center overflow-hidden rounded-md bg-secondary text-muted-foreground">
        {preview ? (
          <img src={preview} alt="" className="size-full object-cover" />
        ) : item.url ? (
          <Link2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
        ) : (
          <FileIcon aria-hidden="true" className="size-4" strokeWidth={1.75} />
        )}
      </span>
      <span className="min-w-0 flex-1 text-left text-sm">
        <span className="block truncate font-medium">{item.name}</span>
        <span
          className={
            failed
              ? 'block text-xs text-destructive'
              : 'block truncate text-xs text-muted-foreground'
          }
        >
          {failed
            ? t('focus.card.files.errors.open')
            : (item.url ?? (item.size_bytes === null ? '' : fileSize(item.size_bytes)))}
        </span>
      </span>
    </>
  );
  const rowClass =
    'flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring';
  return (
    <li className="flex items-center gap-1">
      {item.url ? (
        <a href={item.url} target="_blank" rel="noopener noreferrer" className={rowClass}>
          {body}
        </a>
      ) : (
        <button type="button" onClick={() => void save()} className={rowClass}>
          {body}
        </button>
      )}
      {onRemove ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="-mr-3 text-muted-foreground"
          aria-label={t('focus.card.files.remove', { name: item.name })}
          onClick={onRemove}
        >
          <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </Button>
      ) : null}
    </li>
  );
}
