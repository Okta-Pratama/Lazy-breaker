import { Button, Sheet, SheetContent, SheetHeader } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMySpaces } from '@/features/spaces';
import { useUndoableAction } from '@/shared/use-undoable';
import { TentPicture } from '@/shared/pictures/TentPicture';
import { addQuickTask, type NewTask } from '../lib/add-quick-task';
import { useBoardRepos, useBoards, useDayOptions } from '../lib/hooks';
import { useTaskViewStore } from '../lib/task-view-store';
import { QuickTask } from './QuickTask';

/** Tombol cepat di Hari Ini: menulis tugas pribadi tanpa pindah halaman. */
export function AddTaskButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const spaceId = useMySpaces()?.find((s) => s.kind === 'personal')?.space.id;
  const boards = useBoards()?.filter((b) => b.space_id === spaceId);
  const chosenId = useTaskViewStore((s) => (spaceId ? s.boards[spaceId] : undefined));
  const options = useDayOptions();
  const repos = useBoardRepos();
  const undoable = useUndoableAction();

  const add = async (task: NewTask) => {
    if (!repos || !spaceId || !boards) return;
    const active = boards.filter((b) => !b.is_archived);
    const board = active.find((b) => b.id === chosenId) ?? active[0];
    await undoable(t('focus.quick.added'), ['boards', 'board_columns', 'cards'], () =>
      addQuickTask(repos, task, { board, spaceId, existing: boards }, t),
    );
    setOpen(false);
  };

  return (
    <>
      <Button
        variant="outline"
        size="lg"
        className="bg-card [&_svg]:text-sky"
        aria-label={t('focus.quick.label')}
        onClick={() => setOpen(true)}
      >
        <Plus aria-hidden="true" strokeWidth={1.75} />
        {t('focus.tasks.title')}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent aria-describedby={undefined}>
          <SheetHeader picture={<TentPicture />} closeLabel={t('common.close')}>
            {t('focus.quick.label')}
          </SheetHeader>
          {/* Dengan tenggat hari ini tugasnya langsung terlihat di halaman ini. */}
          {options && boards && spaceId ? (
            <QuickTask options={options} onAdd={add} initialDue="today" stacked />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
