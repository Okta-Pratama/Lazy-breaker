import { Button, Sheet, SheetContent, SheetHeader } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUndoableAction } from '@/shared/use-undoable';
import { TentPicture } from '@/shared/pictures/TentPicture';
import type { NewTask } from '../lib/add-quick-task';
import { useDayOptions } from '../lib/hooks';
import { usePersonalTasks } from '../lib/use-personal-tasks';
import { QuickTask } from './QuickTask';

/** Tombol cepat di Hari Ini: menulis tugas pribadi tanpa pindah halaman. */
export function AddTaskButton() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const tasks = usePersonalTasks();
  const options = useDayOptions();
  const undoable = useUndoableAction();

  const add = async (task: NewTask) => {
    if (!tasks) return;
    await undoable(t('focus.quick.added'), ['boards', 'board_columns', 'cards'], () =>
      tasks.add(task),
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
          {options && tasks ? (
            <QuickTask options={options} onAdd={add} initialDue="today" stacked />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
