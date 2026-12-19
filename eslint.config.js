import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Invariant I9: src/engine is pure TypeScript. Invariant I3: it is deterministic.
const engineImportMessage =
  'src/engine must stay pure (I9): no React, UI, store, link or worker imports. Import only from src/engine and src/rules.';
const engineGlobalMessage = 'src/engine must stay pure (I9): no DOM, storage, network or Web Crypto access.';
const engineClockMessage =
  'src/engine must be deterministic (I3): no clock, randomness or locale-sensitive behaviour.';

const restrictedEngineGlobals = [
  'window',
  'document',
  'localStorage',
  'sessionStorage',
  'fetch',
  'navigator',
  'crypto',
].map((name) => ({ name, message: engineGlobalMessage }));

const restrictedEngineSyntax = [
  { selector: "MemberExpression[object.name='Date'][property.name='now']", message: engineClockMessage },
  { selector: "NewExpression[callee.name='Date']", message: engineClockMessage },
  { selector: "CallExpression[callee.name='Date']", message: engineClockMessage },
  { selector: "MemberExpression[object.name='Math'][property.name='random']", message: engineClockMessage },
  { selector: "MemberExpression[property.name='localeCompare']", message: engineClockMessage },
  { selector: "MemberExpression[property.name='toLocaleString']", message: engineClockMessage },
  { selector: "MemberExpression[property.name='toLocaleLowerCase']", message: engineClockMessage },
  { selector: "MemberExpression[property.name='toLocaleUpperCase']", message: engineClockMessage },
  { selector: "MemberExpression[property.name='toLocaleDateString']", message: engineClockMessage },
  { selector: "MemberExpression[property.name='toLocaleTimeString']", message: engineClockMessage },
];

export default defineConfig([
  globalIgnores(['dist', 'dist-extension', 'dist-extension-firefox', 'node_modules', 'playwright-report', 'test-results', 'coverage']),

  {
    files: ['**/*.{js,mjs,ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      react.configs.flat.recommended,
      react.configs.flat['jsx-runtime'],
      jsxA11y.flatConfigs.recommended,
    ],
    plugins: { 'react-hooks': reactHooks },
    settings: { react: { version: 'detect' } },
    rules: {
      'no-console': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'react/no-danger': 'error',
      'react/prop-types': 'off',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
    },
  },

  // Browser code. src/engine is deliberately left out so DOM globals stay undeclared there.
  {
    files: ['src/**/*.{ts,tsx}', 'extension/**/*.{ts,tsx}'],
    ignores: ['src/engine/**'],
    languageOptions: { globals: globals.browser },
  },

  // Tests may use both browser and Node globals, and may use "!".
  {
    files: ['tests/**/*.{ts,tsx}', '**/*.test.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { '@typescript-eslint/no-non-null-assertion': 'off' },
  },

  // Tooling files run in Node.
  {
    files: ['*.config.{js,mjs,ts}', 'config/**/*.ts', 'scripts/**/*.mjs'],
    languageOptions: { globals: globals.node },
  },

  // The engine. These rules are what make invariants I3 and I9 hold; never relax them.
  {
    files: ['src/engine/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react', message: engineImportMessage },
            { name: 'react-dom', message: engineImportMessage },
            { name: 'lucide-react', message: engineImportMessage },
            { name: '@ui', message: engineImportMessage },
            { name: '@store', message: engineImportMessage },
            { name: '@link', message: engineImportMessage },
          ],
          patterns: [
            { group: ['react/*', 'react-dom/*'], message: engineImportMessage },
            { group: ['@ui/*', '@store/*', '@link/*'], message: engineImportMessage },
            {
              group: ['**/ui', '**/ui/**', '**/store', '**/store/**', '**/link', '**/link/**'],
              message: engineImportMessage,
            },
            { group: ['**/worker', '**/worker/**'], message: engineImportMessage },
          ],
        },
      ],
      'no-restricted-globals': ['error', ...restrictedEngineGlobals],
      'no-restricted-syntax': ['error', ...restrictedEngineSyntax],
    },
  },
]);
