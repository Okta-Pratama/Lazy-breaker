import { useParams } from 'react-router';
import {
  BookNotFound,
  FullscreenMessage,
  ReaderLoader,
  ReaderLoading,
} from '../components/ReaderLoader';
import { useBook } from '../lib/hooks';
import { useReplayPendingProgress } from '../lib/pending-progress';

/** Reader layar penuh: memuat buku dari Dexie lalu file-nya (lihat ReaderLoader). */
export function Component() {
  const { id } = useParams<{ id: string }>();
  const data = useBook(id);
  // Reader dibuka dari posisi tersimpan, jadi tunggu jurnal progres yang tertunda diputar ulang.
  const replayed = useReplayPendingProgress();
  if (data === undefined || !replayed) return <ReaderLoading />;
  if (!data.book) {
    return (
      <FullscreenMessage>
        <BookNotFound />
      </FullscreenMessage>
    );
  }
  return <ReaderLoader data={data} book={data.book} />;
}
