import type { Occurrence } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { NotebookPen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SCENE_BUTTON } from '@/shared/scene-button';
import type { BackState } from '@/shared/use-back-to';
import { useOccurrenceNotebook } from '../lib/hooks';

/** "Buka catatan" di Hari Ini selama jadwal yang ditautkan berlangsung: halaman bertanggal hari itu. */
export function OpenNotesButton({ occurrence }: { occurrence: Occurrence | null }) {
  const { t } = useTranslation();
  const book = useOccurrenceNotebook(occurrence);
  if (!book) return null;
  const state: BackState = { back: '/' };
  return (
    <Button asChild variant="outline" className={SCENE_BUTTON}>
      <Link to={`/notebooks/${book.id}?today=1`} state={state}>
        <NotebookPen aria-hidden="true" strokeWidth={1.75} />
        {t('notebooks.openNotes')}
      </Link>
    </Button>
  );
}
