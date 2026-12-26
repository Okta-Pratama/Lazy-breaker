import { Button } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Markdown from 'react-markdown';
import { TextAreaField } from '@/shared/TextAreaField';

/**
 * Catatan tugas. Yang sudah ada isinya dibuka sebagai tulisan jadi, supaya tautannya bisa langsung
 * ditekan; mengubahnya lewat "Ubah".
 */
export function CardNotes({
  value,
  readOnly,
  onChange,
}: {
  value: string;
  readOnly: boolean;
  onChange: (value: string) => void;
}) {
  const { t } = useTranslation();
  const filled = value.trim() !== '';
  const [writing, setWriting] = useState(!filled);
  if (!filled && readOnly) return null;
  if (writing && !readOnly) {
    return (
      <div className="flex flex-col items-start gap-1 *:first:w-full">
        <TextAreaField
          label={t('focus.card.description')}
          hint={t('focus.card.descriptionHint')}
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {filled ? (
          <Button type="button" variant="link" size="link" onClick={() => setWriting(false)}>
            {t('focus.card.preview')}
          </Button>
        ) : null}
      </div>
    );
  }
  return (
    <section aria-label={t('focus.card.description')} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-sm font-medium">{t('focus.card.description')}</h3>
        {readOnly ? null : (
          <Button type="button" variant="link" size="link" onClick={() => setWriting(true)}>
            {t('focus.card.edit')}
          </Button>
        )}
      </div>
      <div className="flex flex-col gap-2 text-sm leading-relaxed break-words [&_a]:underline [&_a]:underline-offset-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
        <Markdown
          skipHtml
          components={{
            a: ({ href, children }) => (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ),
            img: () => null,
          }}
        >
          {value}
        </Markdown>
      </div>
    </section>
  );
}
