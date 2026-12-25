import { useEffect, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { usePlatform } from '@/app/use-platform';

/** Penanda perangkat ini di catatan versi tiap kotak tulisan. */
export function useDeviceKey(): string | null {
  const { session } = useData();
  const platform = usePlatform();
  const userId = session?.userId;
  const [key, setKey] = useState<string | null>(null);
  useEffect(() => {
    if (!userId) return;
    let gone = false;
    void currentDeviceId(platform, userId, Date.now()).then((id) => {
      if (!gone) setKey(id);
    });
    return () => {
      gone = true;
    };
  }, [platform, userId]);
  return key;
}
