import { formatRupiah, parseRupiah } from '@/features/finance';
import { entryProjectId, newId } from '@lazy-breaker/core';
import {
  Button,
  ConfirmDialog,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  TextField,
} from '@lazy-breaker/ui';
import { Paperclip, Trash2, X } from 'lucide-react';
import { useRef, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { SelectField } from '@/shared/SelectField';
import { SheetActions } from '@/shared/SheetActions';
import { useUndoable, useUndoableAction } from '@/shared/use-undoable';
import { ReceiptPicture } from '@/shared/pictures/ReceiptPicture';
import type { Entry, TeamMoneyData } from '../lib/use-team-money';

/** Sama dengan batas bucket `space-receipts` di server. */
const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;
const RECEIPT_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];

interface EntrySheetProps {
  spaceId: string;
  data: TeamMoneyData;
  /** Pemilik dan Admin; selain itu hanya setoran sendiri. */
  manager: boolean;
  /** Project yang sedang dibuka, untuk catatan baru. */
  projectId: string | null;
  today: string;
  onClose: () => void;
}

export function EntrySheet({ shown, ...props }: EntrySheetProps & { shown: Entry | 'new' | null }) {
  return (
    <Sheet open={shown !== null} onOpenChange={(open) => !open && props.onClose()}>
      <SheetContent>
        {shown ? <EntryForm {...props} entry={shown === 'new' ? null : shown} /> : null}
      </SheetContent>
    </Sheet>
  );
}

type ReceiptProblem = 'receiptSize' | 'receiptType' | 'receiptSend';

function EntryForm({
  spaceId,
  data,
  manager,
  projectId,
  today,
  entry,
  onClose,
}: EntrySheetProps & { entry: Entry | null }) {
  const { t } = useTranslation();
  const { engine, session, receipts } = useData();
  const repo = useRepository('space_money');
  const undoable = useUndoableAction();
  const undoableDelete = useUndoable();
  const picker = useRef<HTMLInputElement>(null);
  // Uang tim lebih sering keluar; anggota biasa hanya bisa menyetor.
  const [kind, setKind] = useState<Entry['kind']>(entry?.kind ?? (manager ? 'out' : 'in'));
  const [amount, setAmount] = useState(entry?.amount ?? 0);
  const [date, setDate] = useState(entry?.entry_date ?? today);
  const [note, setNote] = useState(entry?.note ?? '');
  const [project, setProject] = useState(
    (entry ? entryProjectId(entry, data.allProjects) : projectId) ?? '',
  );
  const [card, setCard] = useState(
    data.cards.some((c) => c.id === entry?.card_id) ? (entry?.card_id ?? '') : '',
  );
  const [file, setFile] = useState<File | null>(null);
  const [kept, setKept] = useState(entry?.receipt_name ?? null);
  const [problem, setProblem] = useState<ReceiptProblem | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);

  const kindName = t(kind === 'in' ? 'teamMoney.in' : 'teamMoney.out');
  const receiptName = file?.name ?? kept;

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    setShowErrors(true);
    if (!repo || !session || saving || amount <= 0 || date === '') return;
    let receipt: Partial<Pick<Entry, 'receipt_path' | 'receipt_name' | 'receipt_type'>> = {};
    if (file) {
      setSaving(true);
      setProblem(null);
      try {
        // Tim yang baru dibuat harus sampai di server dulu, supaya notanya diterima.
        await engine.syncNow();
        const path = `${spaceId}/${session.userId}/${newId(Date.now())}`;
        await receipts.upload(path, file);
        receipt = {
          receipt_path: path,
          receipt_name: file.name.slice(0, 200) || t('teamMoney.form.receipt'),
          receipt_type: file.type,
        };
      } catch (error) {
        console.error('Nota gagal dikirim', error);
        setProblem('receiptSend');
        setSaving(false);
        return;
      }
    } else if (kept === null) {
      receipt = { receipt_path: null, receipt_name: null, receipt_type: null };
    }
    const values = {
      kind,
      amount,
      entry_date: date,
      note: note.trim() || null,
      project_id: project || null,
      card_id: card || null,
    };
    await undoable(
      t('undo.saved', { name: values.note ?? kindName }),
      ['space_money'],
      async () => {
        if (entry) await repo.update(entry.id, { ...values, ...receipt });
        else {
          await repo.create({
            space_id: spaceId,
            receipt_path: null,
            receipt_name: null,
            receipt_type: null,
            ...values,
            ...receipt,
          });
        }
      },
    );
    onClose();
  };

  const pick = (picked: File | undefined) => {
    if (!picked) return;
    if (!RECEIPT_TYPES.includes(picked.type)) setProblem('receiptType');
    else if (picked.size > MAX_RECEIPT_BYTES) setProblem('receiptSize');
    else {
      setProblem(null);
      setFile(picked);
    }
  };

  return (
    <form className="contents" noValidate onSubmit={(e) => void submit(e)}>
      <SheetHeader picture={<ReceiptPicture />} closeLabel={t('common.close')}>
        {t(entry ? 'teamMoney.form.editTitle' : manager ? 'teamMoney.record' : 'teamMoney.deposit')}
      </SheetHeader>
      <SheetDescription className={manager ? 'sr-only' : undefined}>
        {t(manager ? 'teamMoney.emptyBody' : 'teamMoney.form.depositHint')}
      </SheetDescription>
      {manager ? (
        <ChoiceGroup
          name="team-money-kind"
          legend={t('teamMoney.form.kind')}
          value={kind}
          onChange={setKind}
          options={[
            { value: 'out', labelKey: 'teamMoney.out' },
            { value: 'in', labelKey: 'teamMoney.in' },
          ]}
        />
      ) : null}
      <div className="grid items-start gap-4 min-[360px]:grid-cols-2">
        <TextField
          label={t('teamMoney.form.amount')}
          inputMode="numeric"
          autoComplete="off"
          placeholder="Rp250.000"
          value={amount === 0 ? '' : formatRupiah(amount)}
          error={showErrors && amount <= 0 ? t('teamMoney.form.amountError') : null}
          onChange={(e) => setAmount(parseRupiah(e.target.value) ?? 0)}
        />
        <TextField
          label={t('teamMoney.form.date')}
          type="date"
          value={date}
          error={showErrors && date === '' ? t('teamMoney.form.dateError') : null}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
      <TextField
        label={t('teamMoney.form.note')}
        placeholder={t(kind === 'in' ? 'teamMoney.form.noteIn' : 'teamMoney.form.noteOut')}
        maxLength={200}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="grid items-start gap-4 min-[360px]:grid-cols-2">
        <SelectField label={t('teamMoney.form.project')} value={project} onChange={setProject}>
          <option value="">{t('teamMoney.general')}</option>
          {data.projects.map(({ project: p }) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </SelectField>
        <SelectField label={t('teamMoney.form.card')} value={card} onChange={setCard}>
          <option value="">{t('teamMoney.form.cardNone')}</option>
          {data.cards
            .filter((c) => c.completed_at === null || c.id === entry?.card_id)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
        </SelectField>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">{t('teamMoney.form.receipt')}</p>
        {receiptName ? (
          <div className="flex items-center gap-2 text-sm">
            <Paperclip aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
            <span className="min-w-0 flex-1 truncate">{receiptName}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="-mr-3 text-muted-foreground"
              aria-label={t('teamMoney.form.receiptRemove')}
              onClick={() => {
                setFile(null);
                setKept(null);
                setProblem(null);
              }}
            >
              <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="self-start"
            onClick={() => picker.current?.click()}
          >
            <Paperclip aria-hidden="true" strokeWidth={1.75} />
            {t('teamMoney.form.receiptAdd')}
          </Button>
        )}
        <input
          ref={picker}
          type="file"
          hidden
          accept={RECEIPT_TYPES.join(',')}
          onChange={(e) => {
            const picked = e.target.files?.[0];
            // Berkas yang sama boleh dipilih lagi sesudah dihapus.
            e.target.value = '';
            pick(picked);
          }}
        />
        {problem ? (
          <p role="alert" className="text-sm text-destructive">
            {t(`teamMoney.form.${problem}`)}
          </p>
        ) : null}
      </div>
      <SheetActions
        danger={
          entry ? (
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
        <Button type="submit" disabled={saving}>
          {t(saving ? 'teamMoney.form.saving' : 'teamMoney.save')}
        </Button>
      </SheetActions>
      {entry ? (
        <ConfirmDialog
          open={removing}
          onOpenChange={setRemoving}
          title={t('teamMoney.form.deleteTitle')}
          description={t('teamMoney.form.deleteBody')}
          confirmLabel={t('teamMoney.delete')}
          cancelLabel={t('teamMoney.cancel')}
          destructive
          onConfirm={() => {
            if (!repo) return;
            void undoableDelete(entry.note ?? kindName, ['space_money'], () =>
              repo.softDelete(entry.id),
            ).then(onClose);
          }}
        />
      ) : null}
    </form>
  );
}
