import type { Ref } from 'react';
import { ChoiceGroup, type ChoiceOption } from '@/shared/ChoiceGroup';

/** Baris tab di bawah judul; di PC tombol milik isi tabnya duduk di kanan (lewat `actionsRef`). */
export function ViewTabs<T extends string>({
  actionsRef,
  ...choices
}: {
  name: string;
  legend: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  actionsRef: Ref<HTMLDivElement>;
}) {
  return (
    <div className="mt-4 flex items-center justify-between gap-6 sm:mt-6">
      <div className="min-w-0 max-sm:flex-1">
        <ChoiceGroup<T> variant="tabs" className="max-sm:[&>label]:px-1" {...choices} />
      </div>
      <div ref={actionsRef} className="hidden shrink-0 items-center gap-3 lg:flex" />
    </div>
  );
}
