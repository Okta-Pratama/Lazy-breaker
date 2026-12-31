import { lazy, Suspense, useEffect, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { useNoticePanel } from '../lib/notice-panel';

const NoticePanel = lazy(async () => ({ default: (await import('./NoticePanel')).NoticePanel }));

/** Panelnya baru dimuat saat loncengnya pertama ditekan. */
export function NoticeHost() {
  const { session } = useData();
  const open = useNoticePanel((s) => s.open);
  const setOpen = useNoticePanel((s) => s.setOpen);
  const [loaded, setLoaded] = useState(false);
  if (open && !loaded) setLoaded(true);
  // Pindah ke layar penuh atau keluar: jangan terbuka lagi sendiri nanti.
  useEffect(() => () => setOpen(false), [setOpen]);
  return session && loaded ? (
    <Suspense fallback={null}>
      <NoticePanel />
    </Suspense>
  ) : null;
}
