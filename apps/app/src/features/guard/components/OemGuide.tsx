import type { GuardDeviceInfo } from '@lazy-breaker/platform';
import { ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';

/** Merek HP yang punya panduan sendiri (dontkillmyapp.com). */
const BRANDS = new Set([
  'xiaomi',
  'samsung',
  'oppo',
  'realme',
  'vivo',
  'huawei',
  'honor',
  'oneplus',
  'infinix',
  'asus',
]);

/** Tiap merek menaruh penghemat baterainya di tempat lain; ini petunjuk untuk HP yang dipakai. */
export function OemGuide() {
  const { t } = useTranslation();
  const { guard } = usePlatform();
  const [device, setDevice] = useState<GuardDeviceInfo | null>(null);
  useEffect(() => {
    let alive = true;
    guard.getDeviceInfo().then(
      (info) => {
        if (alive) setDevice(info);
      },
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [guard]);
  if (!device) return null;
  const brand = device.manufacturer.toLowerCase();
  const known = BRANDS.has(brand);
  return (
    <div className="border-l-2 pl-4">
      <p className="font-medium">
        {t('guard.setup.battery.oemTitle', {
          brand: brand.charAt(0).toUpperCase() + brand.slice(1),
        })}
      </p>
      <p className="mt-1">{t(`guard.setup.battery.oem.${known ? brand : 'generic'}`)}</p>
      <a
        className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4"
        href={`https://dontkillmyapp.com/${known ? brand : ''}`}
        target="_blank"
        rel="noreferrer"
      >
        {t('guard.setup.battery.guideLink')}
        <ExternalLink aria-hidden="true" className="size-3.5" />
      </a>
    </div>
  );
}
