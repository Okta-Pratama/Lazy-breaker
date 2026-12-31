import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectRow } from './SettingRows';
import { SelectField } from './SelectField';
import { INDONESIA_ZONES, zoneCity, zoneName } from './time-zones';

/** Nama wilayah di depan `Asia/…`; yang lain (UTC, Etc) tidak ditawarkan. */
const REGIONS = [
  'Asia',
  'Australia',
  'Pacific',
  'Indian',
  'Europe',
  'Africa',
  'America',
  'Atlantic',
] as const;

/** Semua zona yang dikenal browser, per wilayah. Kosong di browser lama. */
function otherZones(): { region: string; zones: string[] }[] {
  const all =
    typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
  return REGIONS.map((region) => ({
    region,
    zones: all
      .filter(
        (zone) =>
          zone.startsWith(`${region}/`) && !(INDONESIA_ZONES as readonly string[]).includes(zone),
      )
      .sort((a, b) => zoneCity(a).localeCompare(zoneCity(b))),
  })).filter(({ zones }) => zones.length > 0);
}

/** Zona waktu dipilih dari daftar: Indonesia dulu, lalu kota lain di dunia. */
export function ZoneSelect({
  label,
  value,
  onChange,
  note,
}: {
  label: string;
  value: string;
  onChange: (zone: string) => void;
  /** Diisi = tampil sebagai baris setelan. */
  note?: string;
}) {
  const { t, i18n } = useTranslation();
  const others = useMemo(() => otherZones(), []);
  const known =
    (INDONESIA_ZONES as readonly string[]).includes(value) ||
    others.some(({ zones }) => zones.includes(value));
  const options = (
    <>
      <optgroup label={t('zones.indonesia')}>
        {INDONESIA_ZONES.map((zone) => (
          <option key={zone} value={zone}>
            {`${zoneName(zone, i18n.language)} (${zoneCity(zone)})`}
          </option>
        ))}
      </optgroup>
      {known ? null : <option value={value}>{zoneCity(value)}</option>}
      {others.map(({ region, zones }) => (
        <optgroup key={region} label={t(`zones.regions.${region}`)}>
          {zones.map((zone) => (
            <option key={zone} value={zone}>
              {zoneCity(zone)}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
  return note === undefined ? (
    <SelectField {...{ label, value, onChange }}>{options}</SelectField>
  ) : (
    <SelectRow {...{ label, note, value, onChange }}>{options}</SelectRow>
  );
}
