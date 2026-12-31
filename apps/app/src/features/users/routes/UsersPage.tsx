import type { UserFilter } from '@lazy-breaker/core';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useIsAppAdmin } from '@/app/data/use-app-admin';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { SearchField } from '@/shared/ListControls';
import { SettingsPage } from '@/shared/SettingsPage';
import { useOnline } from '@/shared/use-online';
import { UserList } from '../components/UserList';
import { USERS_KEY } from '../lib/keys';

const PAGE = 50;
const FILTERS: readonly UserFilter[] = ['all', 'disabled', 'admin'];

/** Pengaturan › Pengguna, hanya untuk admin aplikasi. Servernya memeriksa sendiri. */
export function Component() {
  const { t } = useTranslation();
  const { admin } = useData();
  const online = useOnline();
  const isAdmin = useIsAppAdmin();
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<UserFilter>('all');
  const [limit, setLimit] = useState(PAGE);
  const search = useDeferredValue(text.trim());
  const query = useQuery({
    queryKey: [...USERS_KEY, 'list', search, filter, limit],
    queryFn: async ({ signal }) => {
      // Tunggu sampai berhenti mengetik; huruf berikutnya membatalkan yang ini.
      if (search) await new Promise((resolve) => setTimeout(resolve, 250));
      signal.throwIfAborted();
      return admin.users({ search, filter, limit });
    },
    enabled: online,
    retry: false,
    // Daftar lama tetap terlihat selama yang baru dicari.
    placeholderData: keepPreviousData,
  });
  // Bukan admin: halamannya dianggap tidak ada.
  if (query.isError && online && !isAdmin) return <Navigate to="/settings" replace />;
  const list = query.data;
  const total = list ? t('users.count', { count: list.total }) : undefined;
  return (
    <SettingsPage
      section="users"
      status={list && list.recent > 0 ? t('users.recent', { total, count: list.recent }) : total}
    >
      {list ? (
        <div>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <SearchField
              label={t('users.search')}
              value={text}
              onChange={(value) => {
                setText(value);
                setLimit(PAGE);
              }}
              className="flex-[1_1_16rem]"
            />
            <div className="max-sm:w-full">
              <ChoiceGroup
                name="user-filter"
                legend={t('users.filter')}
                variant="tabs"
                value={filter}
                onChange={(value) => {
                  setFilter(value);
                  setLimit(PAGE);
                }}
                options={FILTERS.map((value) => ({ value, labelKey: `users.filters.${value}` }))}
              />
            </div>
          </div>
          {list.users.length > 0 ? (
            <UserList users={list.users} />
          ) : (
            <p role="status" className="border-y py-6 text-muted-foreground">
              {t('users.none')}
            </p>
          )}
          {list.matching > list.users.length ? (
            <Button
              variant="outline"
              className="mt-4"
              disabled={query.isFetching}
              onClick={() => setLimit((old) => old + PAGE)}
            >
              {t('users.showMore')}
            </Button>
          ) : null}
          <p className="mt-4 text-sm text-muted-foreground">{t('users.privacy')}</p>
        </div>
      ) : query.isError || !online ? (
        <p>{t(online ? 'users.loadFailed' : 'users.offline')}</p>
      ) : (
        <Skeleton className="h-80 w-full" />
      )}
    </SettingsPage>
  );
}
