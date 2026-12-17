// Flat config (ESLint 9+/10). Equivalente ao antigo .eslintrc.json + .eslintignore.
import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';

export default defineConfig([
  globalIgnores(['client/', 'dist/', 'coverage/', 'node_modules/', '__mocks__/']),
  {
    files: ['**/*.ts', '**/*.mts'],
    extends: [js.configs.recommended, tsPlugin.configs['flat/recommended'], prettier],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 2020,
      sourceType: 'module',
      parserOptions: { project: 'tsconfig.json' },
      globals: { ...globals.node, ...globals.es2015 },
    },
    rules: {
      // The following rule is enabled only to supplement the inline suppression
      // examples, and because it is not a recommended rule, you should either
      // disable it, or understand what it enforces.
      // https://typescript-eslint.io/rules/explicit-function-return-type/
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
]);
