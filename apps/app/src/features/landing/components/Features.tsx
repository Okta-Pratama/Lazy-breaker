import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { SECTION_BODY, SECTION_TITLE, WRAP } from '../lib/layout';
import { Drawing } from './Sketch';

const LABEL = 'fill-muted-foreground text-[23px]';
/** Urutannya sama dengan letak toples di gambar. */
const JARS = [
  { key: 'food', x: 100 },
  { key: 'snack', x: 200 },
  { key: 'savings', x: 300 },
] as const;

const FEATURES = [
  { key: 'alarm', art: 'alarm' },
  { key: 'team', art: 'board' },
  { key: 'money', art: 'jars' },
] as const;

/** Tiga hal yang paling sering ditanyakan, masing-masing dengan satu gambar. */
export function Features() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="features-title" className="pt-20 lg:pt-28">
      <div id="features" className={cn(WRAP, 'scroll-mt-28')}>
        <div className="lg:flex lg:items-end lg:justify-between lg:gap-14">
          <h2 id="features-title" className={SECTION_TITLE}>
            {t('landing.features.title')}
          </h2>
          <p className={cn(SECTION_BODY, 'mt-3 lg:mt-0 lg:max-w-[27rem]')}>
            {t('landing.features.body')}
          </p>
        </div>
        <ul className="mt-8 grid gap-10 md:grid-cols-3 md:gap-6 lg:mt-12">
          {FEATURES.map(({ key, art }) => (
            <li key={key} className="md:nth-2:mt-14">
              <div className="paper-sheet overflow-hidden rounded-sm">
                <Drawing name={art} viewBox="0 0 400 300">
                  {key === 'alarm' ? (
                    <text x="200" y="284" textAnchor="middle" className={LABEL}>
                      17 + 26 = ?
                    </text>
                  ) : null}
                  {key === 'money'
                    ? JARS.map((jar) => (
                        <text key={jar.key} x={jar.x} y="276" textAnchor="middle" className={LABEL}>
                          {t(`landing.features.jars.${jar.key}`)}
                        </text>
                      ))
                    : null}
                </Drawing>
              </div>
              <h3 className="mt-4 text-2xl leading-snug text-balance">
                {t(`landing.features.items.${key}.title`)}
              </h3>
              <p className="mt-1.5 text-lg leading-normal text-pretty text-muted-foreground">
                {t(`landing.features.items.${key}.body`)}
              </p>
              {key === 'alarm' ? (
                <p className="mt-1.5 text-base text-sky">{t('landing.features.soonAndroid')}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
