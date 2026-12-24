import { redirect, type RouteObject } from 'react-router';

export { SearchHost } from './components/SearchHost';
export { openSearch } from './lib/search-store';

export const searchRoutes: RouteObject[] = [
  // Cari kini lembar di atas halaman mana pun (About #172); alamat lama membukanya di Hari Ini.
  {
    path: 'search',
    loader: ({ request }) => {
      const q = new URL(request.url).searchParams.get('q') ?? '';
      return redirect(`/?${new URLSearchParams({ search: q }).toString()}`);
    },
  },
];
