import { useState } from 'react';

export type Validator = (value: string) => string | null;

/**
 * Validasi "blur dulu": error baru tampil setelah kolom ditinggalkan, lalu langsung hilang
 * begitu nilainya benar. Tidak mengomeli pengguna yang sedang mengetik.
 */
export function useFormField(validate: Validator, initial = '') {
  const [value, setValue] = useState(initial);
  const [touched, setTouched] = useState(false);
  const message = validate(value);
  return {
    value,
    error: touched ? message : null,
    valid: message === null,
    touch: () => setTouched(true),
    inputProps: {
      value,
      onChange: (e: { target: { value: string } }) => setValue(e.target.value),
      onBlur: () => setTouched(true),
    },
  };
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;
