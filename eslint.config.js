import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['legacy/**', 'dist/**', 'build/**', 'coverage/**', 'node_modules/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': 'off',
      'no-console': 'off',
    },
  },
  // FSD-направление импортов: слои не могут импортировать слои «выше».
  // app → pages → widgets → features → entities → shared
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@entities', '@entities/**'], message: 'shared не может импортировать entities (направление FSD).' },
            { group: ['@features', '@features/**'], message: 'shared не может импортировать features (направление FSD).' },
            { group: ['@widgets', '@widgets/**'], message: 'shared не может импортировать widgets (направление FSD).' },
            { group: ['@pages', '@pages/**'], message: 'shared не может импортировать pages (направление FSD).' },
            { group: ['@app', '@app/**'], message: 'shared не может импортировать app (направление FSD).' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/entities/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@features', '@features/**'], message: 'entities не может импортировать features (направление FSD).' },
            { group: ['@widgets', '@widgets/**'], message: 'entities не может импортировать widgets (направление FSD).' },
            { group: ['@pages', '@pages/**'], message: 'entities не может импортировать pages (направление FSD).' },
            { group: ['@app', '@app/**'], message: 'entities не может импортировать app (направление FSD).' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@widgets', '@widgets/**'], message: 'features не может импортировать widgets (направление FSD).' },
            { group: ['@pages', '@pages/**'], message: 'features не может импортировать pages (направление FSD).' },
            { group: ['@app', '@app/**'], message: 'features не может импортировать app (направление FSD).' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/widgets/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@pages', '@pages/**'], message: 'widgets не может импортировать pages (направление FSD).' },
            { group: ['@app', '@app/**'], message: 'widgets не может импортировать app (направление FSD).' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/pages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['@app', '@app/**'], message: 'pages не может импортировать app (направление FSD).' },
          ],
        },
      ],
    },
  },
);
