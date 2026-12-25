import type { Occurrence, RowOf } from '@lazy-breaker/core';
import {
  Button,
  ListRow,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  ROW_LINK_CLASS,
} from '@lazy-breaker/ui';
import { Ellipsis } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { DoneToggle } from '@/shared/DoneToggle';
import type { BackState } from '@/shared/use-back-to';
import type { CheckinStatus } from '../lib/actions';
import { detailHref } from '../lib/links';
import { formatClock } from '../lib/time';
import { useCheckin } from '../lib/use-checkin';

const BACK: BackState = { back: '/' };

/**
 * Satu jadwal yang sudah lewat di Hari Ini: sebaris, dengan lingkaran untuk menandainya selesai.
 * Telat dan Lewati jarang dipakai, jadi ada di menu "…" (03 §3.5).
 */
export function PastItem({
  occurrence,
  checkin,
  timeZone,
  checkable,
}: {
  occurrence: Occurrence;
  checkin: RowOf<'checkins'> | undefined;
  timeZone: string;
  checkable: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { save, undo } = useCheckin();
  const [failed, setFailed] = useState(false);
  const { title, start } = occurrence;
  const href = detailHref(occurrence);
  const status = checkin?.status;
  const done = status === 'done' || status === 'late';

  function run(result: Promise<void>) {
    setFailed(false);
    result.catch((error: unknown) => {
      console.error('Check-in gagal', error);
      setFailed(true);
    });
  }
  const mark = (next: CheckinStatus) => () => run(save(occurrence, next));

  return (
    <ListRow
      compact
      align="center"
      lead={formatClock(start, timeZone, i18n.language)}
      title={
        href ? (
          <Link to={href} state={BACK} className={ROW_LINK_CLASS}>
            {title}
          </Link>
        ) : (
          title
        )
      }
      note={
        failed ? (
          <span role="alert" className="text-destructive">
            {t('schedule.checkin.failed')}
          </span>
        ) : status && status !== 'done' ? (
          t(`schedule.checkin.status.${status}`)
        ) : null
      }
      trailing={
        checkable ? (
          <div className="flex items-center gap-1">
            <Menu>
              <MenuTrigger asChild>
                <Button
                  size="icon"
                  variant="ghost"
                  className="z-10 text-muted-foreground"
                  aria-label={t('schedule.checkin.more', { title })}
                >
                  <Ellipsis aria-hidden="true" strokeWidth={1.75} />
                </Button>
              </MenuTrigger>
              <MenuContent>
                {(['late', 'skipped'] as const)
                  .filter((option) => option !== status)
                  .map((option) => (
                    <MenuItem key={option} onSelect={mark(option)}>
                      {t(`schedule.checkin.${option}`)}
                    </MenuItem>
                  ))}
                {checkin ? (
                  <MenuItem onSelect={() => run(undo(checkin))}>
                    {t('schedule.checkin.undo')}
                  </MenuItem>
                ) : null}
              </MenuContent>
            </Menu>
            <DoneToggle
              done={done}
              skipped={status !== undefined && !done}
              label={t('schedule.checkin.label.done', { title })}
              className="my-0 ml-0"
              onToggle={() => (checkin && done ? run(undo(checkin)) : mark('done')())}
            />
          </div>
        ) : null
      }
    />
  );
}
