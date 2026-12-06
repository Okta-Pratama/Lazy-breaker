import { useParams } from 'react-router';
import {
  BookNotFound,
  FullscreenMessage,
  ReaderLoader,
  ReaderLoading,
} from '../components/ReaderLoader';
import { useBook } from '../lib/hooks';

/** Reader layar penuh: memuat buku dari Dexie lalu file-nya (lihat ReaderLoader). */
export function Component() {
  const { id } = useParams<{ id: string }>();
  const data = useBook(id);
  if (data === undefined) return <ReaderLoading />;
  if (!data.book) {
    return (
      <FullscreenMessage>
        <BookNotFound />
      </FullscreenMessage>
    );
  }
  return <ReaderLoader data={data} book={data.book} />;
}
