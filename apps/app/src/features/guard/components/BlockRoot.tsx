import type { BlockScreen } from '@lazy-breaker/platform';
import { useEffect, useMemo, useState } from 'react';
import { usePlatform } from '@/app/use-platform';
import { BlockScreenView, type BlockScreenActions } from './BlockScreenView';

/**
 * Akar jendela `block` Windows (rute `/block`). Sengaja tanpa DataProvider/router: jendela ini
 * hanya menampilkan isi dari native, jadi tidak membuka database atau sinkronisasi kedua.
 */
export function BlockRoot() {
  const { blockScreen } = usePlatform();
  const [screen, setScreen] = useState<BlockScreen | null>(null);

  useEffect(() => {
    const stop = blockScreen.onChange(setScreen);
    void blockScreen.current().then((current) => {
      if (current) setScreen(current);
    });
    return stop;
  }, [blockScreen]);

  const actions = useMemo<BlockScreenActions>(
    () => ({
      close: () => void blockScreen.close(),
      openRoute: (route) => void blockScreen.openRoute(route),
      emergencyUnlock: () => blockScreen.emergencyUnlock(),
    }),
    [blockScreen],
  );

  if (!screen) return <main className="min-h-dvh bg-background" />;
  return (
    <BlockScreenView key={`${screen.appId}:${screen.reason}`} screen={screen} actions={actions} />
  );
}
