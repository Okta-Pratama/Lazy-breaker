import { formulaIssue } from '@lazy-breaker/core';
import { Button, cn, Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import { ArrowBigUp, ArrowLeft, ArrowRight, Delete, Undo2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import type { FormulaCommand, FormulaField, FormulaImage } from '../lib/formula-engine';
import {
  FORMULA_KEYS,
  FORMULA_TABS,
  letterKeys,
  type FormulaKey,
  type FormulaTab,
} from '../lib/formula-keys';

type Engine = typeof import('../lib/formula-engine');

export type FormulaSheetMode = { kind: 'insert' } | { kind: 'edit'; id: string; latex: string };

/** Lembar Rumus: kolom ketik yang langsung tampil jadi, dengan papan ketiknya sendiri. */
export function FormulaSheet({
  mode,
  onClose,
  onClosed,
  onSubmit,
}: {
  mode: FormulaSheetMode | null;
  /** Setelah lembar tertutup: tempat fokus dikembalikan. */
  onClosed: () => void;
  onClose: () => void;
  onSubmit: (image: FormulaImage) => void;
}) {
  const { t } = useTranslation();
  const editing = mode?.kind === 'edit';
  return (
    <Sheet open={mode !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      {/* Fokus awal dipegang kolom rumus, yang baru ada setelah mesinnya termuat. */}
      <SheetContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          onClosed();
        }}
        className="gap-4"
      >
        <SheetTitle>
          {editing ? t('workspace.formula.editTitle') : t('workspace.formula.title')}
        </SheetTitle>
        {/* Petunjuk mengetik hanya berguna bila ada keyboard; di HP tempatnya untuk tombol. */}
        <SheetDescription className="-mt-3 hidden pointer-fine:block">
          {t('workspace.formula.note')}
        </SheetDescription>
        {mode ? <FormulaLoader mode={mode} onClose={onClose} onSubmit={onSubmit} /> : null}
      </SheetContent>
    </Sheet>
  );
}

interface FormProps {
  mode: FormulaSheetMode;
  onClose: () => void;
  onSubmit: (image: FormulaImage) => void;
}

/** Mesin rumus besar, jadi baru diambil saat lembarnya dibuka. */
function FormulaLoader(props: FormProps) {
  const { t } = useTranslation();
  const [engine, setEngine] = useState<Engine | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    import('../lib/formula-engine')
      .then(async (loaded) => {
        await loaded.loadMathJax();
        if (active) setEngine(loaded);
      })
      .catch((error: unknown) => {
        console.error('Mesin rumus gagal dimuat', error);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  if (engine) return <FormulaForm {...props} engine={engine} />;
  if (failed)
    return (
      <div className="flex flex-col items-start gap-4 text-sm">
        <p role="alert">{t('workspace.formula.loadError')}</p>
        <Button
          size="sm"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
        >
          {t('workspace.editor.retry')}
        </Button>
      </div>
    );
  return (
    <p className="text-sm text-muted-foreground" aria-busy="true">
      {t('workspace.formula.loading')}
    </p>
  );
}

function FormulaForm({ mode, onClose, onSubmit, engine }: FormProps & { engine: Engine }) {
  const { t, i18n } = useTranslation();
  const start = mode.kind === 'edit' ? mode.latex : '';
  const [latex, setLatex] = useState(start);
  const [tab, setTab] = useState<FormulaTab>('basic');
  const [upper, setUpper] = useState(false);
  // Pesan berlaku untuk rumus yang ditolak saja. MathLive mengabarkan ketikan sedikit terlambat,
  // jadi "hapus pesan saat ada ketikan" bisa menghapus pesan yang baru muncul.
  const [rejected, setRejected] = useState<{ latex: string; message: string } | null>(null);
  const error = rejected?.latex === latex ? rejected.message : null;
  const host = useRef<HTMLDivElement>(null);
  const field = useRef<FormulaField | null>(null);
  const issue = formulaIssue(latex);

  const submit = async () => {
    const value = field.current?.value() ?? latex;
    const problem = formulaIssue(value);
    if (problem) {
      if (problem !== 'empty')
        setRejected({ latex: value, message: t(`workspace.formula.issues.${problem}`) });
      return;
    }
    try {
      onSubmit(await engine.renderFormula(value));
    } catch (cause) {
      console.error('Rumus gagal digambar', cause);
      setRejected({ latex: value, message: t('workspace.formula.issues.invalid') });
    }
  };
  // Kolom dibuat sekali; Enter harus memanggil `submit` milik render terbaru.
  const latestSubmit = useRef(submit);
  useEffect(() => {
    latestSubmit.current = submit;
  });

  const label = t('workspace.formula.field');
  const decimalComma = i18n.language.startsWith('id');
  useEffect(() => {
    const parent = host.current;
    if (!parent) return;
    const created = engine.createFormulaField({
      latex: start,
      label,
      decimalComma,
      onInput: setLatex,
      onSubmit: () => void latestSubmit.current(),
    });
    field.current = created;
    parent.append(created.element);
    created.focus();
    return () => {
      field.current = null;
      created.element.remove();
    };
  }, [engine, start, label, decimalComma]);

  const keys = tab === 'letters' ? letterKeys(upper) : FORMULA_KEYS[tab];
  const control = (command: FormulaCommand, Icon: typeof Delete) => (
    <Button
      type="button"
      variant="ghost"
      className="h-11 px-0"
      aria-label={t(`workspace.formula.commands.${command}`)}
      onPointerDown={(e) => e.preventDefault()}
      onClick={() => field.current?.run(command)}
    >
      <Icon aria-hidden="true" strokeWidth={1.75} />
    </Button>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="flex min-w-0 flex-col gap-4"
    >
      <div
        ref={host}
        className="flex min-h-20 items-center rounded-md border bg-background px-2 focus-within:ring-2 focus-within:ring-ring"
      />
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <ChoiceGroup
        name="formula-tab"
        variant="tabs"
        legend={t('workspace.formula.tabsLabel')}
        options={FORMULA_TABS.map((value) => ({
          value,
          labelKey: `workspace.formula.tabs.${value}`,
        }))}
        value={tab}
        onChange={setTab}
      />
      <div className="flex flex-col gap-1.5">
        <div className={cn('grid gap-1.5', tab === 'letters' ? 'grid-cols-7' : 'grid-cols-6')}>
          {keys.map((key) => (
            <Key
              key={key.id}
              item={key}
              markup={key.face ? engine.formulaMarkup(key.face) : null}
              onPress={() => field.current?.insert(key.insert)}
            />
          ))}
        </div>
        <div className={cn('grid gap-1.5', tab === 'letters' ? 'grid-cols-5' : 'grid-cols-4')}>
          {tab === 'letters' ? (
            <Button
              type="button"
              variant={upper ? 'secondary' : 'ghost'}
              className="h-11 px-0"
              aria-label={t('workspace.formula.upper')}
              aria-pressed={upper}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => setUpper((v) => !v)}
            >
              <ArrowBigUp aria-hidden="true" strokeWidth={1.75} />
            </Button>
          ) : null}
          {control('moveToPreviousChar', ArrowLeft)}
          {control('moveToNextChar', ArrowRight)}
          {control('undo', Undo2)}
          {control('deleteBackward', Delete)}
        </div>
      </div>
      <div className="flex justify-end gap-4">
        <Button type="button" variant="ghost" onClick={onClose}>
          {t('workspace.cancel')}
        </Button>
        <Button type="submit" disabled={issue === 'empty'}>
          {mode.kind === 'edit' ? t('workspace.formula.apply') : t('workspace.formula.insert')}
        </Button>
      </div>
    </form>
  );
}

function Key({
  item,
  markup,
  onPress,
}: {
  item: FormulaKey;
  markup: string | null;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const nameKey: string = `workspace.formula.keys.${item.id}`;
  return (
    <button
      type="button"
      aria-label={item.named ? t(nameKey) : undefined}
      title={item.named ? t(nameKey) : undefined}
      // Kursor tetap di kolom rumus saat tombol ditekan.
      onPointerDown={(e) => e.preventDefault()}
      onClick={onPress}
      className="flex h-11 min-w-0 touch-manipulation items-center justify-center overflow-hidden rounded-md bg-secondary text-base outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:bg-accent"
    >
      {markup ? (
        // Isinya dari daftar tombol tetap di formula-keys.ts, bukan dari pengguna.
        <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: markup }} />
      ) : (
        item.text
      )}
    </button>
  );
}
