import { createPlatform } from '@lazy-breaker/platform';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppRoot } from './app/AppRoot';
import { bootstrapServices } from './app/data/services';
import { UpdateToast } from './app/layout/UpdateToast';
import { Providers } from './app/Providers';
import { registerOfflineWeb } from './app/pwa';
import { BlockRoot } from './features/guard';
import './i18n';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Elemen #root tidak ditemukan di index.html');

const platform = createPlatform();
const boot = bootstrapServices(import.meta.env, platform.secureStorage);

// Minta browser tidak membersihkan IndexedDB saat ruang penyimpanan menipis (01-arsitektur §4.1).
if ('storage' in navigator && 'persist' in navigator.storage) void navigator.storage.persist();

// Jendela layar blokir Windows (guard/service.rs) memuat `/block`: tampilan ringan tanpa data.
const isBlockWindow = window.location.pathname === '/block';

if (platform.kind === 'web' && !isBlockWindow) registerOfflineWeb();

createRoot(root).render(
  <StrictMode>
    <Providers platform={platform}>
      {isBlockWindow ? (
        <BlockRoot />
      ) : boot.ok ? (
        <AppRoot services={boot.services} />
      ) : (
        <AppRoot services={null} configError={boot.reason} />
      )}
      <UpdateToast />
    </Providers>
  </StrictMode>,
);
