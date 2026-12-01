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

export default tseslint.config(
  {
    ignores: [
      'legacy/**',
      'docs/**',
      '**/dist/**',
      '**/coverage/**',
      '**/android/**',
      '**/src-tauri/**',
      '.superpowers/**',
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
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message: 'Waktu disuntikkan sebagai parameter di packages/core (CLAUDE.md §7).',
        },
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: 'Waktu disuntikkan sebagai parameter di packages/core (CLAUDE.md §7).',
        },
      ],
    },
  },

  // Aturan lapisan 2 & 3: fitur tidak menyentuh native langsung dan tidak menembus fitur lain.
  {
    files: ['apps/app/src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...nativeBridges,
            {
              regex: '^@/features/[^/]+/.+',
              message: 'Impor fitur lain hanya lewat index.ts-nya: @/features/<nama>.',
            },
            {
              regex: '^\\.\\./\\.\\./',
              message: 'Jangan keluar dari folder fitur dengan ../../; pakai alias @/.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['packages/ui/src/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: nativeBridges }] },
  },

  prettier,
);
