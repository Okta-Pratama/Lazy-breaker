import { parseInviteToken } from '@lazy-breaker/core';
import { Button, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

/** Isian tautan undangan; `onOpen` menerima token di dalamnya. */
export function JoinByLink({ onOpen }: { onOpen: (token: string) => void }) {
  const { t } = useTranslation();
  const [link, setLink] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    const token = parseInviteToken(link);
    if (token) onOpen(token);
    else setError(t(link.trim() ? 'spaces.join.invalid' : 'spaces.join.missing'));
  };

  return (
    <form noValidate onSubmit={submit} className="mt-2 flex flex-col items-start gap-4">
      <TextField
        className="w-full"
        label={t('spaces.join.label')}
        value={link}
        error={error ?? undefined}
        onChange={(e) => {
          setLink(e.target.value);
          setError(null);
        }}
      />
      <Button type="submit" variant="outline">
        {t('spaces.join.submit')}
      </Button>
    </form>
  );
}
