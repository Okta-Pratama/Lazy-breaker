import { lazy } from 'react';
import { redirect, type RouteObject } from 'react-router';

export { FinanceSync } from './components/FinanceSync';
export { AddExpenseButton, TodayFinance } from './components/TodayFinance';
export { useFinanceRows } from './lib/use-finance';
export { useFinanceSettings } from './lib/settings';
export { useMoneyDrafts, type MoneyDrafts } from './lib/use-money-drafts';

/** Dimuat saat Pengaturan › Pengingat dibuka: `index.ts` ikut di berkas awal aplikasi. */
export const FinanceReminders = lazy(async () => ({
  default: (await import('./components/FinanceReminders')).FinanceReminders,
}));

const search = (request: Request) => new URL(request.url).search;

export const financeRoutes: RouteObject[] = [
  { path: 'finance', lazy: () => import('./routes/FinancePage') },
  { path: 'finance/history', lazy: () => import('./routes/HistoryPage') },
  { path: 'finance/expense/new', lazy: () => import('./routes/ExpensePage') },
  { path: 'finance/expense/:id', lazy: () => import('./routes/ExpensePage') },
  { path: 'finance/income/new', lazy: () => import('./routes/IncomePage') },
  { path: 'finance/income/:id', lazy: () => import('./routes/IncomePage') },
  { path: 'finance/rules', lazy: () => import('./routes/RulesPage') },
  { path: 'finance/goals', lazy: () => import('./routes/GoalsPage') },
  { path: 'finance/report', lazy: () => import('./routes/ReportPage') },
  { path: 'settings/finance', lazy: () => import('./routes/FinanceSettingsPage') },
  // Alamat lama: daftar uang keluar dan masuk sekarang satu Riwayat.
  {
    path: 'finance/expenses',
    loader: ({ request }) => redirect(`/finance/history${search(request)}`),
  },
  {
    path: 'finance/income',
    loader: ({ request }) =>
      redirect(
        search(request).includes('kind=')
          ? `/finance/income/new${search(request)}`
          : '/finance/history?view=in',
      ),
  },
];

export { formatDay, formatHistoryDay, formatRupiah, parseRupiah } from './lib/format';
export { useFinanceNote } from './lib/use-settings-note';
