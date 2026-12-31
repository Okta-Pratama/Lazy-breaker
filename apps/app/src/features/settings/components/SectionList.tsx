import { useTranslation } from 'react-i18next';
import { useIsAppAdmin } from '@/app/data/use-app-admin';
import { LinkRow } from '@/shared/LinkRows';
import { Page } from '@/shared/Page';
import { SignpostPicture } from '@/shared/pictures/SignpostPicture';
import { SectionPicture } from '@/shared/SectionPicture';
import { ADMIN_SETTINGS, SETTINGS_GROUPS, settingsPath } from '@/shared/settings-sections';
import { useSectionNotes } from '../lib/use-section-notes';

/** Daftar bagian Pengaturan di HP, dengan pilihan yang sedang berlaku di bawah tiap nama. */
export function SectionList() {
  const { t } = useTranslation();
  const notes = useSectionNotes();
  const isAdmin = useIsAppAdmin();
  return (
    <Page
      title={t('settings.title')}
      description={t('settings.subtitle')}
      picture={<SignpostPicture />}
    >
      <nav aria-label={t('settings.sections.label')} className="divide-y divide-input">
        {(isAdmin ? [...SETTINGS_GROUPS, ADMIN_SETTINGS] : SETTINGS_GROUPS).map((group) => (
          <ul key={group[0]} className="py-2 first:pt-0">
            {group.map((section) => (
              <LinkRow
                key={section}
                tight
                to={settingsPath(section)}
                back={{ back: '/settings' }}
                picture={<SectionPicture section={section} className="w-full" />}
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
