import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import moneyEn from '../assets/app-money-en.webp';
import moneyId from '../assets/app-money-id.webp';
import tasksEn from '../assets/app-tasks-en.webp';
import tasksId from '../assets/app-tasks-id.webp';
import todayEn from '../assets/app-today-en.webp';
import todayId from '../assets/app-today-id.webp';
import { Drawing } from './Sketch';

const SHOTS = {
  id: { today: todayId, tasks: tasksId, money: moneyId },
  en: { today: todayEn, tasks: tasksEn, money: moneyEn },
};

const FRAME = 'absolute inset-0 size-full overflow-visible';
const SHOT = 'absolute object-cover object-top-left';

/**
 * Tampilan asli aplikasi di laptop dan HP yang digambar tangan. Letak layarnya dalam persen, mengikuti
 * bingkai di `brand/landing/art.html`. Di layar sempit hanya satu HP, supaya isinya masih terbaca.
 */
export function Devices({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();
  const shots = SHOTS[i18n.language === 'en' ? 'en' : 'id'];
  return (
    <div role="img" aria-label={t('landing.download.shot')} className={className}>
      <div className="relative hidden aspect-[1264/470] sm:block">
        <img
          src={shots.today}
          alt=""
          loading="lazy"
          className={cn(SHOT, 'top-[6.4%] left-[19.8%] h-[82.6%] w-[49%]')}
        />
        <Drawing name="laptop" viewBox="0 0 1264 470" className={FRAME} />
        <img
          src={shots.tasks}
          alt=""
          loading="lazy"
          className={cn(SHOT, 'top-[21.3%] left-[68%] h-[69.1%] w-[11.9%] rounded-[9%/4%]')}
        />
        <img
          src={shots.money}
          alt=""
          loading="lazy"
          className={cn(SHOT, 'top-[15.3%] left-[82%] h-[69.1%] w-[11.9%] rounded-[9%/4%]')}
        />
        <Drawing name="phones" viewBox="0 0 1264 470" className={FRAME} />
      </div>
      <div className="relative aspect-[350/270] sm:hidden">
        <img
          src={shots.today}
          alt=""
          loading="lazy"
          className={cn(SHOT, 'top-[7.4%] left-[4.6%] h-[58%] w-[71.4%]')}
        />
        <Drawing name="laptopSmall" viewBox="0 0 350 270" className={FRAME} />
        <img
          src={shots.tasks}
          alt=""
          loading="lazy"
          className={cn(SHOT, 'top-[20%] left-[70.3%] h-[73.7%] w-[26.3%] rounded-[9%/4%]')}
        />
        <Drawing name="phoneSmall" viewBox="0 0 350 270" className={FRAME} />
      </div>
    </div>
  );
}
