import { Sheet, SheetContent, SheetTitle } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { useNoticePanel } from '../lib/notice-panel';
import { NoticeList } from './NoticeList';
import { ReminderSettingsLink } from './ReminderSettingsLink';

/**
 * Pemberitahuan di layar bersidebar: menempel di kanan sidebar, halaman di belakangnya tetap terang
 * dan bisa diklik. Di bawah sidebar (`z-30`), supaya ia tampak keluar dari sana.
 */
export function NoticePanel() {
  const { t } = useTranslation();
  const open = useNoticePanel((s) => s.open);
  const setOpen = useNoticePanel((s) => s.setOpen);
  const { pathname, search } = useLocation();
  const back = pathname + search;
  const close = () => setOpen(false);
  return (
    <Sheet modal={false} open={open} onOpenChange={setOpen}>
      <SheetContent
        side="left"
        aria-describedby={undefined}
        className="left-[104px] z-30 block w-[420px] max-w-[calc(100vw-104px)] overflow-y-auto bg-background shadow-[12px_0_32px_rgb(20_40_60/0.12)] max-sm:hidden can-hover:left-[72px] sm:px-5.5 sm:py-7"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement | null)?.focus();
        }}
        // Loncengnya sendiri yang menutup; tanpa ini ia tertutup lalu langsung terbuka lagi.
        onInteractOutside={(event) => {
          if ((event.target as Element | null)?.closest('[data-notice-bell]')) {
            event.preventDefault();
          }
        }}
      >
        <div className="mb-3 flex min-h-7 items-center justify-between gap-4">
          <SheetTitle className="text-xl">{t('notices.title')}</SheetTitle>
          <ReminderSettingsLink back={back} onOpen={close} />
        </div>
        <NoticeList back={back} onOpen={close} />
      </SheetContent>
    </Sheet>
  );
}
