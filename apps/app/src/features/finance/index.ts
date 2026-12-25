import type { RouteObject } from 'react-router';

export { FinanceSync } from './components/FinanceSync';
export { TodayFinance } from './components/TodayFinance';
export { useFinanceRows } from './lib/use-finance';
export { useFinanceSettings } from './lib/settings';

export const financeRoutes: RouteObject[] = [
  { path: 'finance', lazy: () => import('./routes/FinancePage') },
  { path: 'finance/expenses', lazy: () => import('./routes/ExpensesPage') },
  { path: 'finance/expense/new', lazy: () => import('./routes/ExpensePage') },
  { path: 'finance/expense/:id', lazy: () => import('./routes/ExpensePage') },
  { path: 'finance/rules', lazy: () => import('./routes/RulesPage') },
  { path: 'finance/income', lazy: () => import('./routes/IncomePage') },
  { path: 'finance/goals', lazy: () => import('./routes/GoalsPage') },
  { path: 'finance/report', lazy: () => import('./routes/ReportPage') },
  { path: 'settings/finance', lazy: () => import('./routes/FinanceSettingsPage') },
];

export { formatRupiah } from './lib/format';
