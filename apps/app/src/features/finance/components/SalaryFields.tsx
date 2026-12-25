import type { FinanceSettings } from '@lazy-breaker/core';
import { TextField } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatRupiah, parseRupiah } from '../lib/format';
import { parsePayday } from '../lib/settings';
import type { FinanceSettingsPatch } from '../lib/settings';

/**
 * Tanggal gajian dan gaji per bulan di Pengaturan. Tersimpan saat isiannya ditinggalkan, bukan tiap
 * ketikan: mengetik "25" tidak boleh sempat memindahkan semua catatan ke tanggal 2.
 */
export function SalaryFields({
  settings,
  onSave,
}: {
  settings: FinanceSettings;
  onSave: (patch: FinanceSettingsPatch) => void;
}) {
  const { t } = useTranslation();
  const [payday, setPayday] = useState(String(settings.payday));
  const [salary, setSalary] = useState(settings.salaryAmount);
  // Diubah dari tempat lain (Urungkan, perangkat lain): isian yang basi akan menyimpan nilai lamanya
  // lagi begitu ditinggalkan. Hanya isian yang berubah yang disegarkan.
  const [stored, setStored] = useState(settings);
  if (stored !== settings) {
    setStored(settings);
    if (stored.payday !== settings.payday) setPayday(String(settings.payday));
    if (stored.salaryAmount !== settings.salaryAmount) setSalary(settings.salaryAmount);
  }
  const day = parsePayday(payday);
  const commit = () => {
    if (day !== null && day !== settings.payday) onSave({ payday: day });
    if (salary !== settings.salaryAmount) onSave({ salaryAmount: salary });
  };
  return (
    <form
      noValidate
      className="grid grid-cols-[minmax(0,1fr)] gap-6"
      onBlur={commit}
      onSubmit={(e) => {
        e.preventDefault();
        commit();
      }}
    >
      <TextField
        label={t('finance.setup.payday')}
        hint={t('finance.settings.paydayHint')}
        inputMode="numeric"
        inputClassName="max-w-32"
        value={payday}
        error={day === null ? t('finance.setup.paydayError') : null}
        onChange={(e) => setPayday(e.target.value.replace(/\D/g, '').slice(0, 2))}
      />
      <TextField
        label={t('finance.setup.salary')}
        hint={t('finance.setup.salaryHint')}
        inputMode="numeric"
        placeholder="Rp8.000.000"
        value={salary === null ? '' : formatRupiah(salary)}
        onChange={(e) => setSalary(parseRupiah(e.target.value))}
      />
      {/* Enter menyimpan tanpa tombol; tombol tersembunyi ini membuatnya berlaku di semua peramban. */}
      <button type="submit" className="sr-only" tabIndex={-1}>
        {t('finance.save')}
      </button>
    </form>
  );
}
