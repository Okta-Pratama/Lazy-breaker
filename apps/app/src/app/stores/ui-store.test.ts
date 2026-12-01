import { afterEach, describe, expect, it, vi } from 'vitest';
import { useUiStore } from './ui-store';

afterEach(() => {
  vi.restoreAllMocks();
  useUiStore.setState({ theme: 'system', language: 'id', sidebarCollapsed: false });
});

describe('useUiStore', () => {
  it('memakai default tema sistem, bahasa Indonesia, sidebar terbuka', () => {
    const { theme, language, sidebarCollapsed } = useUiStore.getState();
    expect({ theme, language, sidebarCollapsed }).toEqual({
      theme: 'system',
      language: 'id',
      sidebarCollapsed: false,
    });
  });

  it('menyimpan pilihan tema ke localStorage dengan kunci lb-ui', () => {
    useUiStore.getState().setTheme('dark');
    expect(useUiStore.getState().theme).toBe('dark');
    expect(localStorage.getItem('lb-ui')).toContain('"theme":"dark"');
  });

  it('membalik status sidebar', () => {
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().sidebarCollapsed).toBe(true);
  });

  it('tidak crash saat localStorage melempar error', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });
    expect(() => useUiStore.getState().setLanguage('en')).not.toThrow();
    expect(useUiStore.getState().language).toBe('en');
  });
});
