import { formatRupiah, parseRupiah } from '@/features/finance';
import {
  Button,
  ConfirmDialog,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  TextField,
} from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { SheetActions } from '@/shared/SheetActions';
import { useUndoable, useUndoableAction } from '@/shared/use-undoable';
import { SavingsPicture } from '@/shared/pictures/SavingsPicture';
import type { Project } from '../lib/use-team-money';

export function ProjectSheet({
  spaceId,
  shown,
  onClose,
}: {
  spaceId: string;
  /** `new` = buat baru, `null` = tertutup. */
  shown: Project | 'new' | null;
  onClose: () => void;
}) {
  return (
    <Sheet open={shown !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent>
        {shown ? (
          <ProjectForm
            spaceId={spaceId}
            project={shown === 'new' ? null : shown}
            onClose={onClose}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function ProjectForm({
  spaceId,
  project,
  onClose,
}: {
  spaceId: string;
  project: Project | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const repo = useRepository('space_projects');
  const undoable = useUndoableAction();
  const undoableDelete = useUndoable();
  const [name, setName] = useState(project?.name ?? '');
  const [budget, setBudget] = useState(project?.budget ?? null);
  const [showErrors, setShowErrors] = useState(false);
  const [removing, setRemoving] = useState(false);
  const cleanName = name.trim();

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    setShowErrors(true);
    if (!repo || cleanName === '') return;
    const values = { name: cleanName, budget: budget === 0 ? null : budget };
    await undoable(t('undo.saved', { name: cleanName }), ['space_projects'], async () => {
      if (project) await repo.update(project.id, values);
      else await repo.create({ space_id: spaceId, ...values });
    });
    onClose();
  };

  return (
    <form className="contents" noValidate onSubmit={(e) => void submit(e)}>
      <SheetHeader picture={<SavingsPicture />} closeLabel={t('common.close')}>
        {project ? t('teamMoney.editProject', { name: project.name }) : t('teamMoney.addProject')}
      </SheetHeader>
      <SheetDescription className="sr-only">
        {t('teamMoney.projectForm.budgetHint')}
      </SheetDescription>
      <TextField
        label={t('teamMoney.projectForm.name')}
        placeholder={t('teamMoney.projectForm.nameExample')}
        maxLength={80}
        value={name}
        error={showErrors && cleanName === '' ? t('teamMoney.projectForm.nameError') : null}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label={t('teamMoney.projectForm.budget')}
        hint={t('teamMoney.projectForm.budgetHint')}
        inputMode="numeric"
        placeholder="Rp5.000.000"
        value={budget === null ? '' : formatRupiah(budget)}
        onChange={(e) => setBudget(parseRupiah(e.target.value))}
      />
      <SheetActions
        danger={
          project ? (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive"
              onClick={() => setRemoving(true)}
            >
              <Trash2 aria-hidden="true" strokeWidth={1.75} />
              {t('teamMoney.delete')}
            </Button>
          ) : null
        }
      >
        <Button type="button" variant="outline" onClick={onClose}>
          {t('teamMoney.cancel')}
        </Button>
        <Button type="submit">{t('teamMoney.save')}</Button>
      </SheetActions>
      {project ? (
        <ConfirmDialog
          open={removing}
          onOpenChange={setRemoving}
          title={t('teamMoney.projectForm.deleteTitle', { name: project.name })}
          description={t('teamMoney.projectForm.deleteBody')}
          confirmLabel={t('teamMoney.delete')}
          cancelLabel={t('teamMoney.cancel')}
          destructive
          onConfirm={() => {
            if (!repo) return;
            void undoableDelete(project.name, ['space_projects'], () =>
              repo.softDelete(project.id),
            ).then(onClose);
          }}
        />
      ) : null}
    </form>
  );
}
