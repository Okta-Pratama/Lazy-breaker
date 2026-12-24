import { TextField, type TextFieldProps } from '@lazy-breaker/ui';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Kolom kata sandi dengan tombol lihat/sembunyikan, supaya salah ketik di HP mudah dicek. */
export function PasswordField(props: Omit<TextFieldProps, 'type' | 'trailing'>) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          aria-label={t(visible ? 'auth.password.hide' : 'auth.password.show')}
          onClick={() => setVisible((v) => !v)}
          className="flex size-11 items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
        </button>
      }
    />
  );
}
