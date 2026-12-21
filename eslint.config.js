// @ts-check
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const nativeBridges = [
  { group: ['@capacitor/*'], message: 'Pakai @lazy-breaker/platform (01-arsitektur §2 aturan 2).' },
  {
    group: ['@tauri-apps/*'],
    message: 'Pakai @lazy-breaker/platform (01-arsitektur §2 aturan 2).',
  },
];

// no-restricted-imports tidak memeriksa import() dinamis, jadi dijaga lewat selector AST.
const nativeDynamicImports = [
  {
    selector: 'ImportExpression[source.value=/^@(capacitor|tauri-apps)\\//]',
    message: 'Pakai @lazy-breaker/platform (01-arsitektur §2 aturan 2).',
  },
];

const crossFeatureDynamicImport = {
  selector: 'ImportExpression[source.value=/^@\\/features\\/[^/]+\\//]',
  message: 'Impor fitur lain hanya lewat index.ts-nya: @/features/<nama>.',
};

/** @param {string} escapeRegex pola import relatif yang keluar dari folder fitur */
const featurePatterns = (escapeRegex) => [
  ...nativeBridges,
  {
    regex: '^@/features/[^/]+/.+',
    message: 'Impor fitur lain hanya lewat index.ts-nya: @/features/<nama>.',
  },
  {
    regex: escapeRegex,
    message: 'Jangan keluar dari folder fitur dengan import relatif; pakai alias @/.',
  },
];

export default tseslint.config(
  {
    ignores: [
      'docs/**',
      '**/dist/**',
      '**/coverage/**',
      '**/android/**',
      '**/src-tauri/**',
      '.superpowers/**',
      // Kode pihak ketiga yang disalin apa adanya (lihat README di foldernya).
      'apps/app/src/vendor/**',
      // Hasil `pnpm db:types` (Supabase CLI); diperiksa lewat typecheck, bukan lint.
      'packages/db/src/database.types.ts',
      // Berkas runtime alat lain (diabaikan git), bukan kode proyek.
      '.github/modernize/**',
      // Edge Function Deno (npm: import, global Deno) dan bundle hasil `pnpm coach:bundle`.
      'supabase/functions/**',
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
      globals: { ...globals.browser },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // Angka di template string (mis. `Fase ${n}`) wajar dan aman.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
    },
  },
  {
    files: ['**/*.js', '**/*.config.ts'],
    ...tseslint.configs.disableTypeChecked,
    languageOptions: {
      ...tseslint.configs.disableTypeChecked.languageOptions,
      globals: { ...globals.node },
    },
  },

  // React (app + ui)
  {
    files: ['apps/app/src/**/*.{ts,tsx}', 'packages/ui/src/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true, allowExportNames: ['Component', 'buttonVariants'] },
      ],
    },
  },

  // Aturan lapisan 1: packages/core murni.
  {
    files: ['packages/core/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-*', 'react/*'],
              message: 'packages/core tidak boleh memakai React.',
            },
            { group: ['dexie', 'dexie/*'], message: 'packages/core tidak boleh memakai Dexie.' },
            { group: ['@supabase/*'], message: 'packages/core tidak boleh memakai Supabase.' },
            ...nativeBridges,
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        ...nativeDynamicImports,
        {
          selector: 'ImportExpression[source.value=/^(react|dexie|@supabase\\/)/]',
          message: 'packages/core murni: tanpa React, Dexie, atau Supabase.',
        },
        // Date.now() dan globalThis.Date.now() / window.Date.now()
        ...[
          "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          "CallExpression[callee.object.property.name='Date'][callee.property.name='now']",
          "NewExpression[callee.name='Date'][arguments.length=0]",
          "NewExpression[callee.property.name='Date'][arguments.length=0]",
        ].map((selector) => ({
          selector,
          message: 'Waktu disuntikkan sebagai parameter di packages/core (CLAUDE.md §7).',
        })),
      ],
    },
  },

  // Aturan lapisan 2: seluruh app (app/, shared/, features/) dan ui tidak menyentuh native langsung.
  {
    files: ['apps/app/src/**/*.{ts,tsx}', 'packages/ui/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: nativeBridges }],
      'no-restricted-syntax': ['error', ...nativeDynamicImports],
    },
  },

  // Aturan lapisan 3: fitur hanya memakai fitur lain lewat index.ts-nya.
  // Dua blok terpisah karena opsi no-restricted-imports tidak digabung antar blok:
  // file di akar fitur (index.ts) tidak boleh `../` sama sekali; file lebih dalam tidak boleh `../../`.
  {
    files: ['apps/app/src/features/*/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: featurePatterns('^\\.\\./') }],
      'no-restricted-syntax': ['error', ...nativeDynamicImports, crossFeatureDynamicImport],
    },
  },
  {
    files: ['apps/app/src/features/*/*/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: featurePatterns('^\\.\\./\\.\\./') }],
      'no-restricted-syntax': ['error', ...nativeDynamicImports, crossFeatureDynamicImport],
    },
  },

  prettier,
);
