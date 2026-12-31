import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { Page } from '@/shared/Page';
import { BookPicture } from '@/shared/pictures/BookPicture';
import { AnnotationList } from '../components/AnnotationList';

const KINDS = ['note', 'highlight', 'bookmark'] as const;
type Kind = (typeof KINDS)[number];

/** Catatan, sorotan, dan penanda dari semua bacaan. */
export function Component() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const kind = KINDS.find((k) => k === params.get('view')) ?? 'note';
  return (
    <Page picture={<BookPicture />} title={t('books.notes.title')} backTo="/focus?view=books">
      <ChoiceGroup<Kind>
        name="notes-kind"
        legend={t('books.notes.label')}
        variant="tabs"
        value={kind}
        onChange={(next) => setParams(next === 'note' ? {} : { view: next }, { replace: true })}
        options={KINDS.map((k) => ({ value: k, labelKey: `books.notes.tabs.${k}` }))}
      />
      <div className="mt-6">
        <AnnotationList kind={kind} />
      </div>
    </Page>
  );
}
