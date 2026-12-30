import { useTranslation } from 'react-i18next';
import { LinkRow } from '@/shared/LinkRows';
import { Page } from '@/shared/Page';
import { SETTINGS_GROUPS, SETTINGS_ICONS, settingsPath } from '@/shared/settings-sections';
import { useSectionNotes } from '../lib/use-section-notes';

/** Daftar bagian Pengaturan di HP, dengan pilihan yang sedang berlaku di bawah tiap nama. */
export function SectionList() {
  const { t } = useTranslation();
  const notes = useSectionNotes();
  return (
    <Page title={t('settings.title')}>
      <nav aria-label={t('settings.sections.label')} className="divide-y divide-input">
        {SETTINGS_GROUPS.map((group) => (
          <ul key={group[0]} className="divide-y py-1 first:pt-0">
            {group.map((section) => (
              <LinkRow
                key={section}
                tight
                to={settingsPath(section)}
                back={{ back: '/settings' }}
                icon={SETTINGS_ICONS[section]}
                title={t(`settings.sections.${section}`)}
                note={notes[section]}
              />
            ))}
          </ul>
        ))}
      </nav>
    </Page>
  );
}
