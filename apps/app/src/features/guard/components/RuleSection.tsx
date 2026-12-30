import { Section, Switch } from '@lazy-breaker/ui';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Fold } from '@/shared/Fold';

/**
 * Satu aturan yang bisa dimatikan: aturannya ditulis sebagai kalimat dengan angka yang sedang
 * berlaku, dan isiannya baru terbuka bila mau diubah.
 */
export function RuleSection({
  id,
  title,
  note,
  checked,
  onChange,
  children,
}: {
  id: string;
  title: string;
  note: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <Section
      id={id}
      title={title}
      action={
        <Switch className="-my-2" checked={checked} aria-label={title} onCheckedChange={onChange} />
      }
    >
      <p className="max-w-[60ch] text-sm text-muted-foreground">{note}</p>
      {checked ? (
        <div className="mt-3 border-y">
          <Fold open={open} controls={`${id}-fields`} onToggle={() => setOpen(!open)}>
            {t('guard.settings.change')}
          </Fold>
          {open ? (
            <ul id={`${id}-fields`} className="divide-y border-t">
              {children}
            </ul>
          ) : null}
        </div>
      ) : null}
    </Section>
  );
}
