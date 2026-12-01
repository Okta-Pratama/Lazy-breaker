import { createPlatform } from '@lazy-breaker/platform';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppRoot } from './app/AppRoot';
import { createServices, readSupabaseEnv } from './app/data/services';
import { Providers } from './app/Providers';
import './i18n';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemen #root tidak ditemukan di index.html');

const platform = createPlatform();
const env = readSupabaseEnv(import.meta.env);
const services = env ? createServices(env, platform.secureStorage) : null;

// Minta browser tidak membersihkan IndexedDB saat ruang penyimpanan menipis (01-arsitektur §4.1).
if ('storage' in navigator && 'persist' in navigator.storage) void navigator.storage.persist();

createRoot(root).render(
  <StrictMode>
    <Providers platform={platform}>
      <AppRoot services={services} />
    </Providers>
  </StrictMode>,
);
