import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useActiveSpaceStore } from './active-space-store';

/**
 * Terima undangan lalu langsung sync (isi ruang ditarik penuh oleh sync engine), jadikan ruang
 * itu aktif, dan buka halamannya.
 */
export function useJoinSpace() {
  const { engine } = useData();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setActiveSpace = useActiveSpaceStore((s) => s.setActiveSpace);
  const [busy, setBusy] = useState(false);

  const run = async (accept: () => Promise<string>) => {
    setBusy(true);
    try {
      const spaceId = await accept();
      await engine.syncNow();
      await queryClient.invalidateQueries({ queryKey: ['my-space-invites'] });
      setActiveSpace(spaceId);
      void navigate(`/spaces/${spaceId}`, { replace: true });
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}
