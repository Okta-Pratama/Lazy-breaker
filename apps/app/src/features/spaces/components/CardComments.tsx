import {
  extractMentions,
  findMentionQuery,
  insertMention,
  type MentionCandidate,
  type RowOf,
} from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Button, ConfirmDialog } from '@lazy-breaker/ui';
import { useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { useMemberNames, useMemberProfiles, useSpaceMembers } from '../lib/hooks';

type Comment = RowOf<'card_comments'>;

const textareaClass =
  'min-h-20 w-full rounded-md border border-input bg-card px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm';

/** Anggota aktif lain yang bisa disebut (nama asli, bukan "Kamu"). */
function useMentionCandidates(spaceId: string): MentionCandidate[] {
  const { session } = useData();
  const members = useSpaceMembers(spaceId);
  const profiles = useMemberProfiles(spaceId);
  return useMemo(() => {
    const active = new Set((members ?? []).map((m) => m.user_id));
    return profiles
      .filter((p) => active.has(p.userId) && p.userId !== session?.userId && p.displayName)
      .map((p) => ({ userId: p.userId, name: p.displayName }));
  }, [members, profiles, session?.userId]);
}

/** Komentar kartu ruang tim + sebutan `@nama` (11-fitur-tim §4). Pembaca juga boleh berkomentar. */
export function CardComments({ cardId, spaceId }: { cardId: string; spaceId: string }) {
  const { t, i18n } = useTranslation();
  const { db, engine, session } = useData();
  const repo = useRepository('card_comments');
  const nameOf = useMemberNames(spaceId);
  const candidates = useMentionCandidates(spaceId);
  const comments = useLiveRows(
    async () =>
      (await db.rows('card_comments').where('card_id').equals(cardId).toArray())
        .filter((c) => c.deleted_at === null)
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    [db, cardId],
  );
  const [editing, setEditing] = useState<Comment | null>(null);
  const [deleting, setDeleting] = useState<Comment | null>(null);
  const timeFormat = useMemo(
    () => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }),
    [i18n.language],
  );

  const save = async (body: string, existing: Comment | null) => {
    if (!repo) return;
    const mentions = extractMentions(body, candidates);
    if (existing) await repo.update(existing.id, { body, mentions });
    else await repo.create({ space_id: spaceId, card_id: cardId, body, mentions });
    setEditing(null);
    void engine.syncNow();
  };

  return (
    <section aria-labelledby="card-comments" className="flex flex-col gap-3 border-t pt-4">
      <h3 id="card-comments" className="text-sm font-semibold">
        {t('spaces.comments.title')}
      </h3>
      {comments && comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('spaces.comments.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {(comments ?? []).map((c) => (
            <li key={c.id} className="rounded-lg bg-secondary/60 p-3 text-sm">
              <p className="flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{nameOf(c.user_id)}</span>
                <time dateTime={c.created_at}>{timeFormat.format(new Date(c.created_at))}</time>
                {c.updated_at > c.created_at ? <span>· {t('spaces.comments.edited')}</span> : null}
              </p>
              {editing?.id === c.id ? (
                <CommentEditor
                  initial={c.body}
                  candidates={candidates}
                  submitLabel={t('spaces.comments.save')}
                  onCancel={() => setEditing(null)}
                  onSubmit={(body) => save(body, c)}
                />
              ) : (
                <p className="mt-1 break-words whitespace-pre-wrap">{c.body}</p>
              )}
              {c.user_id === session?.userId && editing?.id !== c.id ? (
                <div className="mt-1 flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setEditing(c)}>
                    {t('spaces.comments.edit')}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleting(c)}>
                    {t('spaces.comments.delete')}
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <CommentEditor
        candidates={candidates}
        submitLabel={t('spaces.comments.send')}
        onSubmit={(body) => save(body, null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => (open ? undefined : setDeleting(null))}
        title={t('spaces.comments.deleteTitle')}
        confirmLabel={t('spaces.comments.delete')}
        cancelLabel={t('spaces.comments.cancel')}
        destructive
        onConfirm={() => {
          if (deleting && repo) {
            void repo.softDelete(deleting.id).then(() => engine.syncNow());
          }
          setDeleting(null);
        }}
      />
    </section>
  );
}

/**
 * Kotak komentar dengan saran anggota saat mengetik `@`. Bukan `<form>` karena komentar tampil
 * di dalam formulir detail kartu (form bersarang tidak sah di HTML).
 */
function CommentEditor({
  initial = '',
  candidates,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: string;
  candidates: MentionCandidate[];
  submitLabel: string;
  onSubmit: (body: string) => Promise<void>;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState(initial);
  const [caret, setCaret] = useState(initial.length);
  const [busy, setBusy] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const query = findMentionQuery(text, caret);
  const suggestions = query
    ? candidates
        .filter((c) =>
          c.name.toLocaleLowerCase('id').startsWith(query.query.toLocaleLowerCase('id')),
        )
        .slice(0, 5)
    : [];

  const track = (e: SyntheticEvent<HTMLTextAreaElement>) =>
    setCaret(e.currentTarget.selectionStart);

  const pick = (name: string) => {
    if (!query) return;
    const next = insertMention(text, query.start, caret, name);
    setText(next.text);
    setCaret(next.caret);
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(next.caret, next.caret);
    });
  };

  const submit = async () => {
    const body = text.trim().slice(0, 4000);
    if (!body) return;
    setBusy(true);
    try {
      await onSubmit(body);
      setText('');
      setCaret(0);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-1 flex flex-col gap-2">
      <textarea
        ref={area}
        aria-label={initial ? t('spaces.comments.edit') : t('spaces.comments.label')}
        className={textareaClass}
        placeholder={t('spaces.comments.placeholder')}
        value={text}
        maxLength={4000}
        onChange={(e) => {
          setText(e.target.value);
          setCaret(e.target.selectionStart);
        }}
        onSelect={track}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            void submit();
          }
        }}
      />
      {suggestions.length > 0 ? (
        <ul aria-label={t('spaces.comments.mentionSuggestions')} className="flex flex-wrap gap-1">
          {suggestions.map((s) => (
            <li key={s.userId}>
              <Button type="button" size="sm" variant="outline" onClick={() => pick(s.name)}>
                @{s.name}
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
            {t('spaces.comments.cancel')}
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          disabled={busy || !text.trim()}
          onClick={() => void submit()}
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}
