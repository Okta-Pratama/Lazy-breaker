import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import type { MySpace } from '@/features/spaces';
import type { BackState } from '@/shared/use-back-to';
import { createNotebook, type NotebookInput } from '../lib/actions';
import { useDeviceKey } from '../lib/use-device-key';
import { NotebookSheet } from './NotebookSheet';

/** Lembar buku baru; sesudah dibuat, bukunya langsung terbuka. */
export function NewNotebook({
  mine,
  open,
  onClose,
  back,
}: {
  mine: MySpace;
  open: boolean;
  onClose: () => void;
  back: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const notebooks = useRepository('notebooks');
  const pages = useRepository('notebook_pages');
  const device = useDeviceKey();
  const space = { id: mine.space.id, kind: mine.kind };

  async function create(input: NotebookInput) {
    if (!notebooks || !pages || !device) return;
    const book = await createNotebook({ notebooks, pages }, space.id, input, device, t);
    const state: BackState = { back };
    void navigate(`/notebooks/${book.id}`, { state });
  }
  return (
    <NotebookSheet
      // Kunci perangkat terbaca sesaat setelah halaman terbuka.
      open={open && device !== null}
      space={space}
      onClose={onClose}
      onSave={create}
    />
  );
}
