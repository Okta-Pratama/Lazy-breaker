import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { SECTION_BODY, SECTION_TITLE, WRAP } from '../lib/layout';
import { Drawing, SketchLine } from './Sketch';

const LABEL = 'fill-muted-foreground text-[23px]';
/** Urutannya sama dengan letak toples di gambar. */
const JARS = [
  { key: 'food', x: 100 },
  { key: 'snack', x: 200 },
  { key: 'savings', x: 300 },
] as const;

const FEATURES = [
  { key: 'alarm', art: 'alarm', top: 26, tilt: '-rotate-[1.4deg]' },
  { key: 'team', art: 'board', top: 12, tilt: 'rotate-[1deg]' },
  { key: 'money', art: 'jars', top: 32, tilt: '-rotate-[0.7deg]' },
] as const;

const MORE = ['schedule', 'notes', 'timer', 'books', 'lock'] as const;

/** Tiga hal yang paling sering ditanyakan, masing-masing satu gambar yang ditempel di kertas. */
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
        <ul className="mt-8 grid gap-12 md:grid-cols-3 md:gap-7 lg:mt-14 lg:gap-10">
          {FEATURES.map(({ key, art, top, tilt }) => (
            <li key={key} className="group/card">
              <div
                className={cn(
                  'paper-sheet paper-taped rounded-sm transition-transform duration-300 ease-out group-hover/card:rotate-0',
                  tilt,
                )}
              >
                <Drawing name={art} viewBox={`24 ${top} 352 272`} className={`sketch-${art}`}>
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
              <h3 className="mt-6 text-2xl leading-snug text-balance">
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
        <dl className="relative mt-14 grid gap-x-10 gap-y-6 pt-8 sm:grid-cols-2 lg:mt-16 lg:grid-cols-5 lg:gap-x-8">
          <SketchLine className="absolute inset-x-0 top-0" />
          {MORE.map((key) => (
            <div key={key}>
              <dt className="text-xl leading-snug">{t(`landing.features.more.${key}.title`)}</dt>
              <dd className="mt-1 text-base leading-normal text-pretty text-muted-foreground">
                {t(`landing.features.more.${key}.body`)}
                {key === 'lock' ? (
                  <span className="mt-1 block text-sky">{t('landing.features.soonBoth')}</span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
