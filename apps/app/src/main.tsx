import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { useTranslation } from 'react-i18next';
import { Providers } from './app/providers';
import './i18n';
import './index.css';

// Sementara: diganti RouterProvider di Tugas 6.
function Bootstrap() {
  const { t } = useTranslation();
  return <h1 className="p-6 text-2xl font-bold text-primary">{t('app.name')}</h1>;
}

const root = document.getElementById('root');
if (!root) throw new Error('Elemen #root tidak ditemukan di index.html');

createRoot(root).render(
  <StrictMode>
    <Providers>
      <Bootstrap />
    </Providers>
  </StrictMode>,
);
