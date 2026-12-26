import { useEffect, useRef } from 'react';

/**
 * Setelah tombol simpan ditekan dan ada isian yang salah: fokus pindah ke isian pertama yang salah,
 * karena tombolnya menempel di bawah layar dan isian itu bisa sudah tergulir jauh ke atas.
 * `errors` harus array baru setiap kali disimpan.
 */
export function useFocusError(errors: readonly string[]) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (errors.length === 0) return;
    const field = form.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"], [aria-describedby$="-error"] input',
    );
    field?.focus();
  }, [errors]);
  return form;
}
