import { useQuery } from '@tanstack/react-query';
import { useOnline } from '@/shared/use-online';
import { useData } from './data-context';

/** Admin aplikasi (tabel `app_admins`). Hanya untuk menampilkan menunya; server memeriksa sendiri. */
export function useIsAppAdmin(): boolean {
  const { books, session } = useData();
  const online = useOnline();
  const query = useQuery({
    queryKey: ['app-admin', session?.userId],
    queryFn: () => books.catalog.isAdmin(),
    enabled: online && Boolean(session?.userId),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  return query.data === true;
}
