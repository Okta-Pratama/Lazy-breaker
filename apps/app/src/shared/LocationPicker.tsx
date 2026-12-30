import { CITIES, nearestCity, type GeoPoint } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { MapPin } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SelectField } from './SelectField';

export interface PickedLocation extends GeoPoint {
  /** `null` bila jauh dari kota yang dikenal (mis. di luar negeri). */
  city: string | null;
}

const GPS = 'gps';

/**
 * Lokasi untuk waktu sholat: pilih kota, atau pakai GPS. Kota manual selalu ada supaya pengguna
 * yang menolak izin lokasi (atau perangkatnya tanpa GPS) tetap mendapat waktu sholat.
 */
export function LocationPicker({
  value,
  onPick,
  note,
}: {
  value: PickedLocation | null;
  onPick: (location: PickedLocation) => void;
  /** Diisi (boleh `null`) = tampil sebagai baris setelan: nama di kiri, pilihannya di kanan. */
  note?: string | null;
}) {
  const row = note !== undefined;
  const cityId = useId();
  const { t } = useTranslation();
  const [state, setState] = useState<'idle' | 'locating' | 'failed'>('idle');
  const known = CITIES.some((c) => c.name === value?.city);

  function locate() {
    if (!('geolocation' in navigator)) {
      setState('failed');
      return;
    }
    setState('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // 5 desimal = numeric(8,5) di database (±1 m).
        const point = {
          latitude: Number(pos.coords.latitude.toFixed(5)),
          longitude: Number(pos.coords.longitude.toFixed(5)),
        };
        setState('idle');
        onPick({ ...point, city: nearestCity(point)?.name ?? null });
      },
      () => setState('failed'),
      { timeout: 15_000, maximumAge: 10 * 60_000 },
    );
  }

  return (
    <div
      className={
        row
          ? 'flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5'
          : 'flex flex-col gap-3'
      }
    >
      {row ? (
        <div className="min-w-0 flex-[1_1_8rem]">
          <label htmlFor={cityId} className="leading-snug font-medium">
            {t('location.city')}
          </label>
          {note ? <p className="mt-1 text-sm text-muted-foreground">{note}</p> : null}
        </div>
      ) : null}
      <div
        className={cn(
          'flex flex-wrap items-end gap-2',
          // Dibalik supaya daftar kotanya sejajar dengan isian baris lain di tepi kanan.
          row &&
            'min-w-0 flex-[1_1_17.5rem] sm:max-w-70 xl:max-w-none xl:flex-initial xl:flex-row-reverse',
        )}
      >
        <SelectField
          label={t('location.city')}
          id={cityId}
          hideLabel={row}
          className={row ? 'flex-[1_1_100%] xl:w-70 xl:flex-initial' : 'flex-[1_1_11rem]'}
          value={known ? (value?.city ?? '') : value ? GPS : ''}
          onChange={(name) => {
            const city = CITIES.find((c) => c.name === name);
            if (!city) return;
            setState('idle');
            onPick({ latitude: city.latitude, longitude: city.longitude, city: city.name });
          }}
        >
          <option value="" disabled>
            {t('location.choose')}
          </option>
          {value && !known ? <option value={GPS}>{t('location.gps')}</option> : null}
          {CITIES.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </SelectField>
        <Button type="button" variant="outline" disabled={state === 'locating'} onClick={locate}>
          <MapPin aria-hidden="true" strokeWidth={1.75} />
          {t(state === 'locating' ? 'location.locating' : 'location.useCurrent')}
        </Button>
      </div>
      {state === 'failed' ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {t('location.failed')}
        </p>
      ) : null}
    </div>
  );
}
