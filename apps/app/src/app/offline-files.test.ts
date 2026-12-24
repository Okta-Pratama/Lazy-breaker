import { expect, it } from 'vitest';
import { appFiles } from '../../vite-plugin-offline';

const chunk = (fileName: string, id: string, imports: string[] = []) => ({
  type: 'chunk',
  fileName,
  facadeModuleId: id,
  moduleIds: [id],
  imports,
});

it('menyimpan halaman aplikasi, melewati import dinamis milik paket', () => {
  const bundle = {
    'main.js': { ...chunk('main.js', '/src/main.tsx', ['vendor.js']), isEntry: true },
    'vendor.js': chunk('vendor.js', '/node_modules/react/index.js'),
    'editor.js': {
      ...chunk('editor.js', '/src/Editor.tsx', ['excalidraw.js']),
      viteMetadata: { importedCss: new Set(['editor.css']) },
    },
    'excalidraw.js': chunk('excalidraw.js', '/node_modules/excalidraw/index.js'),
    'gantt.js': chunk('gantt.js', '/node_modules/mermaid/gantt.js'),
    'editor.css': { type: 'asset', fileName: 'editor.css' },
  };
  const dynamic: Record<string, string[]> = {
    '/src/main.tsx': ['/src/Editor.tsx'],
    '/node_modules/excalidraw/index.js': ['/node_modules/mermaid/gantt.js'],
  };
  expect([...appFiles(bundle, (id) => dynamic[id] ?? [])].sort()).toEqual([
    'editor.css',
    'editor.js',
    'excalidraw.js',
    'main.js',
    'vendor.js',
  ]);
});
