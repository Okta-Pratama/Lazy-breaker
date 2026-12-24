import { Card, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { ChevronRight, Gamepad2, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { QuotaSummary } from '../lib/summary';
import { SettingRow } from './SettingRow';

/** Kunci aplikasi: sisa Waktu Santai (ketukannya membuka penjelasan) dan aplikasi yang dibatasi. */
export function LockSection({
  summary,
  locked,
  apps,
}: {
  summary: QuotaSummary;
  /** Lazy Lock sedang mengunci. */
  locked: boolean;
  apps: { count: number; to: string };
}) {
  const { t } = useTranslation();
  const { granted, used, remaining, rows } = summary;
  const known = rows.length > 0 || used > 0;
  return (
    <Section id="lock-title" title={t('guard.lock.title')}>
      <Card>
        <ul className="divide-y">
          <SettingRow
            icon={Gamepad2}
            title={
              <Link to="/guard/stats" className={ROW_LINK_CLASS}>
                {known
                  ? t('guard.lock.leisure', { minutes: remaining })
                  : t('guard.lock.leisureNone')}
              </Link>
            }
            note={
              <>
                {known ? t('guard.lock.used', { used, granted }) : t('guard.lock.none')}
                {locked ? <span className="block">{t('guard.lock.locked')}</span> : null}
              </>
            }
          >
            <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
          </SettingRow>
          <SettingRow
            icon={Lock}
            title={
              <Link to={apps.to} className={ROW_LINK_CLASS}>
                {t('guard.lock.apps')}
              </Link>
            }
            note={
              apps.count > 0
                ? t('guard.lock.appsCount', { count: apps.count })
                : t('guard.lock.appsNone')
            }
          >
            <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
          </SettingRow>
        </ul>
      </Card>
    </Section>
  );
}
