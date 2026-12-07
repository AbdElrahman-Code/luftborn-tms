// @ts-check
const eslint = require('@eslint/js');
const { defineConfig, globalIgnores } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const prettier = require('eslint-config-prettier/flat');
const boundaries = require('eslint-plugin-boundaries');

module.exports = defineConfig([
  // The brief and its generated data are inputs, not code we maintain.
  globalIgnores(['dist/', '.angular/', 'coverage/', 'senior-frontend-test/']),
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: 'app',
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: 'app',
          style: 'kebab-case',
        },
      ],
      // Every component is OnPush (see the Performance Optimization section of the brief).
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@typescript-eslint/explicit-member-accessibility': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/prefer-control-flow': 'error',
    },
  },
  // The console is written in one place, core/logging/logger.ts, which keeps warnings out of
  // production builds. Specs may spy on it.
  {
    files: ['src/**/*.ts'],
    ignores: ['src/**/*.spec.ts', 'src/app/core/logging/logger.ts'],
    rules: { 'no-console': 'error' },
  },
  // Architecture: docs/ARCHITECTURE.md section 1, as lint rules. A wrong-way import fails lint and
  // the pre-commit hook. Every file under src/app is one of these elements; the closest one wins.
  {
    files: ['src/**/*.ts'],
    plugins: { boundaries },
    settings: {
      'import/resolver': {
        typescript: {
          project: ['tsconfig.app.json', 'tsconfig.spec.json'],
          noWarnOnMultipleProjects: true,
        },
      },
      'boundaries/elements': [
        { type: 'testing', pattern: 'src/testing', partialMatch: false },
        { type: 'mock-backend', pattern: 'src/app/mock-backend', partialMatch: false },
        { type: 'core', pattern: 'src/app/core/*', capture: ['area'], partialMatch: false },
        // Before `shared`, so a kernel file is typed `kernel`, not `shared` (the first match wins).
        { type: 'kernel', pattern: 'src/app/shared/kernel', partialMatch: false },
        { type: 'shared', pattern: 'src/app/shared/*', capture: ['area'], partialMatch: false },
        ...['domain', 'data', 'state', 'ui', 'forms', 'pages'].map((layer) => ({
          type: layer,
          pattern: `src/app/features/*/${layer}`,
          capture: ['feature'],
          partialMatch: false,
        })),
        // The rest of a feature: its index.ts, its providers, its dialog service, a page component.
        {
          type: 'feature',
          pattern: 'src/app/features/*',
          capture: ['feature'],
          partialMatch: false,
        },
      ],
      'boundaries/files': [
        { category: 'test', pattern: '**/*.spec.ts' },
        { category: 'source', pattern: '**/*.ts' },
      ],
      'boundaries/files-single-match': true,
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'allow',
          checkAllOrigins: true,
          policies: [
            // Specs of the domain may use the shared test fixtures; the domain itself may not.
            {
              from: { element: { type: 'domain' }, file: { categories: 'source' } },
              disallow: { to: { element: { type: '!{domain,kernel}' } } },
              message: 'domain/ is pure TypeScript: it imports only domain files and shared/kernel',
            },
            {
              from: { element: { type: 'domain' }, file: { categories: 'source' } },
              disallow: { to: { module: { origin: 'external' } } },
              message: 'domain/ is pure TypeScript: no Angular or other packages',
            },
            // The shared kernel: pure TypeScript that domain/ of every feature may share.
            {
              from: { element: { type: 'kernel' }, file: { categories: 'source' } },
              disallow: { to: { element: { type: '!kernel' } } },
              message: 'shared/kernel/ is pure TypeScript: it imports only other kernel files',
            },
            {
              from: { element: { type: 'kernel' }, file: { categories: 'source' } },
              disallow: { to: { module: { origin: 'external' } } },
              message: 'shared/kernel/ is pure TypeScript: no Angular or other packages',
            },
            {
              from: { element: { type: 'ui' } },
              disallow: { to: { element: { types: ['state', 'data', 'pages'] } } },
              message: 'ui/ is presentational: it may not import state/, data/ or pages/',
            },
            {
              from: { element: { type: 'state' } },
              disallow: { to: { element: { types: ['ui', 'pages'] } } },
              message: 'state/ may not import ui/ or pages/',
            },
            {
              from: { element: { type: 'state' } },
              disallow: { dependency: { source: '@angular/common/http{,/**}' } },
              message: 'state/ talks to the backend through the TaskGateway port, never HttpClient',
            },
            {
              from: { element: { type: 'data' } },
              disallow: { to: { element: { types: ['ui', 'state', 'pages'] } } },
              message: 'data/ may not import ui/, state/ or pages/',
            },
            {
              from: { element: { type: 'core' } },
              disallow: {
                to: {
                  element: {
                    types: ['feature', 'domain', 'data', 'state', 'ui', 'forms', 'pages'],
                  },
                },
              },
              message:
                'core/ may not import a feature: declare a port in core and bind it in provideX()',
            },
            {
              from: { element: { type: 'core' }, file: { categories: 'source' } },
              disallow: { to: { element: { type: 'mock-backend' } } },
              message: 'core/ may not import the demo backend; app.config.ts wires it',
            },
            {
              from: { element: { type: 'shared' } },
              disallow: {
                to: {
                  element: {
                    types: ['feature', 'domain', 'data', 'state', 'ui', 'forms', 'pages', 'core'],
                  },
                },
              },
              message: 'shared/ is generic: it may not import core/ or a feature',
            },
            {
              from: { file: { categories: 'source' } },
              disallow: { to: { element: { type: 'testing' } } },
              message: 'Only specs may import src/testing',
            },
            // One feature reaches another, and the demo backend reaches a feature, only through
            // the feature's index.ts.
            {
              from: {
                element: { types: ['feature', 'domain', 'data', 'state', 'ui', 'forms', 'pages'] },
              },
              disallow: {
                to: {
                  element: {
                    types: ['feature', 'domain', 'data', 'state', 'ui', 'forms', 'pages'],
                    captured: { feature: '!{{ from.element.captured.feature }}' },
                  },
                },
              },
              message: 'Import another feature only through its index.ts (@features/<name>)',
            },
            {
              from: { element: { type: 'mock-backend' } },
              disallow: {
                to: {
                  element: {
                    types: ['feature', 'domain', 'data', 'state', 'ui', 'forms', 'pages'],
                  },
                },
              },
              message: 'The demo backend may use a feature only through its index.ts',
            },
            {
              from: {
                element: {
                  types: [
                    'feature',
                    'domain',
                    'data',
                    'state',
                    'ui',
                    'forms',
                    'pages',
                    'mock-backend',
                  ],
                },
              },
              allow: { to: { element: { type: 'feature', fileInternalPath: 'index.ts' } } },
            },
          ],
        },
      ],
    },
  },
  // Must stay last: switches off every formatting rule that would fight Prettier.
  prettier,
]);
