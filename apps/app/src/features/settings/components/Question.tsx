import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Fold } from '@/shared/Fold';

/** Satu pertanyaan umum; jawabannya terbuka di bawahnya. */
export function Question({ id }: { id: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <li>
      <Fold
        open={open}
        onToggle={() => setOpen(!open)}
        controls={`faq-${id}`}
        className="font-medium text-foreground"
      >
        {t(`help.faq.${id}.q`)}
      </Fold>
      <p
        id={`faq-${id}`}
        hidden={!open}
        className="max-w-[70ch] pb-4 text-sm text-muted-foreground"
      >
        {t(`help.faq.${id}.a`)}
      </p>
    </li>
  );
}
