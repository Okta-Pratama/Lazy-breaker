import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from './ChoiceGroup';

const PATHS = { schedule: '/settings/schedule', focus: '/settings/productivity' } as const;
type Tab = keyof typeof PATHS;

/** Pengaturan Produktif terbagi dua halaman milik dua fitur; tab ini membuatnya terasa satu. */
export function ProductiveSettingsTabs({ value }: { value: Tab }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation() as { state: unknown };
  return (
    <ChoiceGroup<Tab>
      name="productive-settings"
      legend={t('settings.productive.label')}
      variant="tabs"
      value={value}
      onChange={(next) => void navigate(PATHS[next], { replace: true, state })}
      options={(['schedule', 'focus'] as const).map((v) => ({
        value: v,
        labelKey: `settings.productive.${v}`,
      }))}
    />
  );
}
