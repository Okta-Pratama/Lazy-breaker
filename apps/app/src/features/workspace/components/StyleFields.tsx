import { parseColor, type Reading } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { Ban } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { parseNumber } from '../lib/parse-number';

const BOX =
  'flex min-w-0 items-center rounded-md border border-input bg-card focus-within:border-ring focus-within:ring-1 focus-within:ring-ring';
const INPUT =
  'h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground';

/**
 * Isian yang baru diterapkan saat Enter atau pindah fokus. Selama tidak sedang diketik, isinya
 * mengikuti papan, jadi angka ikut berubah saat bendanya digeser.
 */
function DraftInput({
  value,
  label,
  placeholder,
  onApply,
  onStep,
  onFocus,
  inputMode,
}: {
  value: string;
  label: string;
  placeholder?: string | undefined;
  onApply: (text: string) => void;
  onStep?: (by: number) => void;
  onFocus?: () => void;
  inputMode?: 'decimal' | 'text';
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const apply = () => {
    if (draft !== null && draft.trim() !== '' && draft !== value) onApply(draft);
    setDraft(null);
  };
  return (
    <input
      aria-label={label}
      value={draft ?? value}
      placeholder={placeholder}
      inputMode={inputMode}
      autoComplete="off"
      spellCheck={false}
      onChange={(e) => setDraft(e.target.value)}
      onFocus={(e) => {
        e.currentTarget.select();
        onFocus?.();
      }}
      onBlur={apply}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          apply();
          e.currentTarget.select();
        }
        if (e.key === 'Escape') setDraft(null);
        if (onStep && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
          e.preventDefault();
          setDraft(null);
          onStep((e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 10 : 1));
        }
      }}
      className={INPUT}
    />
  );
}

export function NumberField({
  value,
  label,
  prefix,
  suffix,
  min,
  disabled = false,
  tall = false,
  trailing,
  onChange,
}: {
  value: Reading<number>;
  label: string;
  prefix: ReactNode;
  suffix?: string;
  min?: number;
  disabled?: boolean;
  tall?: boolean;
  /** Tombol kecil di ujung kanan. */
  trailing?: ReactNode;
  onChange: (value: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const shown =
    typeof value === 'number'
      ? new Intl.NumberFormat(i18n.language, {
          maximumFractionDigits: 2,
          useGrouping: false,
        }).format(value)
      : '';
  const set = (next: number) => onChange(min === undefined ? next : Math.max(min, next));
  return (
    <div
      className={cn(
        BOX,
        'gap-2 px-2.5',
        tall ? 'h-11' : 'h-9',
        disabled && 'opacity-60',
        trailing && 'pr-1',
      )}
    >
      <span
        aria-hidden="true"
        className="shrink-0 text-sm text-muted-foreground [&_svg]:size-4 [&_svg]:stroke-[1.75]"
      >
        {prefix}
      </span>
      {disabled ? (
        <span aria-label={label} className="flex-1 text-sm">
          {shown}
        </span>
      ) : (
        <DraftInput
          value={shown}
          label={label}
          placeholder={value === 'mixed' ? t('workspace.style.mixed') : undefined}
          inputMode="decimal"
          onApply={(text) => {
            const next = parseNumber(text);
            if (next !== null) set(next);
          }}
          onStep={(by) => {
            if (typeof value === 'number') set(value + by);
          }}
        />
      )}
      {suffix && value !== 'mixed' ? (
        <span aria-hidden="true" className="text-sm text-muted-foreground">
          {suffix}
        </span>
      ) : null}
      {trailing}
    </div>
  );
}

/**
 * `change` bawaan peramban datang saat selesai memilih; React hanya menyediakan yang terus-menerus.
 * Selama dipilih, nilainya disimpan di sini: `value` dari papan menyusul belakangan, dan React
 * akan menimpa isiannya dengan nilai lama itu tepat sebelum `change` dibaca.
 */
export function LiveInput({
  type,
  value,
  label,
  className,
  onChange,
  onFocus,
  ...range
}: {
  type: 'color' | 'range';
  value: string;
  label: string;
  className?: string;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: string, live: boolean) => void;
  onFocus?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const latest = useRef(onChange);
  const typed = useRef<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [seen, setSeen] = useState(value);
  const [picking, setPicking] = useState(false);
  if (value !== seen) {
    setSeen(value);
    if (!picking) setDraft(null);
  }
  useEffect(() => {
    latest.current = onChange;
  });
  useEffect(() => {
    const element = input.current;
    if (!element) return;
    const done = () => {
      latest.current(typed.current ?? element.value, false);
      typed.current = null;
      setPicking(false);
    };
    element.addEventListener('change', done);
    return () => element.removeEventListener('change', done);
  }, []);
  return (
    <input
      ref={input}
      type={type}
      aria-label={label}
      value={draft ?? value}
      onChange={(e) => {
        typed.current = e.target.value;
        setDraft(e.target.value);
        setPicking(true);
        onChange(e.target.value, true);
      }}
      onFocus={onFocus}
      className={className}
      {...range}
    />
  );
}

/** Warna seperti yang tampil di papan: Excalidraw membalik warnanya di tema gelap. */
export const CANVAS_TONE = 'dark:[filter:invert(93%)_hue-rotate(180deg)]';

export function ColorField({
  value,
  label,
  active,
  clearable = false,
  clearLabel,
  swatch,
  trailing,
  tall = false,
  onChange,
  onActivate,
}: {
  value: Reading<string>;
  label: string;
  active: boolean;
  /** Boleh "tidak ada" (isi dan garis). */
  clearable?: boolean;
  clearLabel?: string | undefined;
  /** Latar kotak warna bila bukan satu warna. */
  swatch?: string | undefined;
  trailing?: ReactNode;
  tall?: boolean;
  onChange: (color: string, live: boolean) => void;
  onActivate: () => void;
}) {
  const { t } = useTranslation();
  const none = value === 'transparent';
  const mixed = value === 'mixed';
  const color = value && !none && !mixed ? value : null;
  const hex = color ? parseColor(color) : null;
  return (
    <div
      data-active={active || undefined}
      className={cn(BOX, 'gap-2 pr-1 pl-2', tall ? 'h-11' : 'h-9')}
    >
      <span
        className={cn(
          'relative size-5 shrink-0 overflow-hidden rounded border border-foreground/20 focus-within:ring-2 focus-within:ring-ring',
          CANVAS_TONE,
          none &&
            'bg-[repeating-linear-gradient(135deg,#fff_0_4px,#d4d4d4_4px_6px)] dark:filter-none',
          mixed && 'bg-[linear-gradient(135deg,#fff_50%,#343434_50%)]',
        )}
        style={color ? { background: swatch ?? color } : undefined}
      >
        <LiveInput
          type="color"
          value={hex ?? '#1e1e1e'}
          label={t('workspace.style.pick', { name: label })}
          className="absolute -inset-2 size-9 cursor-pointer opacity-0"
          onFocus={onActivate}
          onChange={onChange}
        />
      </span>
      <DraftInput
        value={color ? (hex ?? color).replace('#', '').toUpperCase() : ''}
        label={t('workspace.style.code', { name: label })}
        placeholder={t(none ? 'workspace.style.none' : 'workspace.style.mixed')}
        onFocus={onActivate}
        onApply={(text) => {
          const next = parseColor(text);
          if (next) onChange(next, false);
        }}
      />
      <span
        aria-hidden="true"
        className={cn('text-sm text-muted-foreground', !clearable && !trailing && 'pr-2')}
      >
        {label}
      </span>
      {trailing}
      {clearable ? (
        <FieldButton
          label={clearLabel ?? t('workspace.style.clear', { name: label })}
          pressed={none}
          onClick={() => {
            onActivate();
            onChange('transparent', false);
          }}
        >
          <Ban aria-hidden="true" />
        </FieldButton>
      ) : null}
    </div>
  );
}

/** Tombol ikon kecil di dalam isian. */
export function FieldButton({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      onClick={onClick}
      className="grid size-7 shrink-0 place-items-center rounded text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-secondary aria-pressed:text-foreground [&_svg]:size-4 [&_svg]:stroke-[1.75]"
    >
      {children}
    </button>
  );
}

export interface Choice<T> {
  value: T;
  label: string;
  view: ReactNode;
}

/** Beberapa pilihan bergambar dalam satu bingkai. */
export function Choices<T extends string | number | boolean>({
  value,
  label,
  choices,
  tall = false,
  onChange,
}: {
  value: Reading<T>;
  label: string;
  choices: Choice<T>[];
  tall?: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex min-w-0 gap-0.5 rounded-md border border-input bg-card p-0.5"
    >
      {choices.map((choice) => (
        <button
          key={String(choice.value)}
          type="button"
          aria-label={choice.label}
          title={choice.label}
          aria-pressed={value === choice.value}
          onClick={() => onChange(choice.value)}
          className={cn(
            'grid min-w-0 flex-1 place-items-center rounded text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-pressed:bg-secondary aria-pressed:text-foreground [&_svg]:size-4 [&_svg]:stroke-[1.75]',
            tall ? 'h-9.5' : 'h-7.5',
          )}
        >
          {choice.view}
        </button>
      ))}
    </div>
  );
}

/** Contoh garis untuk pilihan tebal dan gaya garis. */
export const StrokeSample = ({ width, dash }: { width: number; dash?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 24 8" className="h-2! w-6! stroke-current">
    <path d="M3 4h18" strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} />
  </svg>
);

export function Field({
  title,
  note,
  action,
  children,
}: {
  title: string;
  note?: string | undefined;
  /** Sakelar di ujung kanan judul. */
  action?: ReactNode;
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <div className={cn('flex justify-between gap-2', action ? 'items-center' : 'items-baseline')}>
        <h3 id={id} className="text-sm font-medium">
          {title}
        </h3>
        {note ? <span className="text-xs text-muted-foreground">{note}</span> : null}
        {action}
      </div>
      {children}
    </section>
  );
}
