import { FlatCompat } from '@eslint/eslintrc'
import eslintPluginAstro from 'eslint-plugin-astro'
import eslintPluginPerfectionist from 'eslint-plugin-perfectionist'
import { defineConfig } from 'eslint/config'
import eslintPluginTypeScript from 'typescript-eslint'

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname
})

const message = 'The site uses the design system. Import the component from @drimworks/ui.'

const sharedUiImports = { message, regex: '(^|/)shared/ui(?!/(avatar|head)\\.astro$)(/|$)' }

const siblingUiImports = { message, regex: '^(\\.|\\.\\./ui)(?!/(avatar|head)\\.astro$)(/|$)' }

// The plugin lets frontmatter use names that other server code must not use, such as `sessionStorage`.
const astroConfigs = eslintPluginAstro.configs['flat/recommended'].map(config =>
  config.name === 'astro/base' ? { ...config, languageOptions: { ...config.languageOptions, globals: {} } } : config
)

export default defineConfig([
  {
    ignores: [
      'dist/',
      '.astro/',
      '**/.astro/',
      'src/env.d.ts',
      '.history/',
      './playwright-report/',
      // JSON with speculation rules. The number is its place among the scripts that the Astro plugin extracts, so it can
      // change with them. `eslint --debug` shows it.
      'src/shared/ui/head.astro/2_*.ts'
    ]
  },
  {
    extends: [eslintPluginTypeScript.configs.recommended],
    files: ['**/*.ts', '**/*.astro'],
    languageOptions: {
      parserOptions: {
        project: true
      }
    }
  },
  astroConfigs,
  // Comes after both lists, because the TypeScript one switches off checks that `astro check` does not make.
  compat.extends('eslint-config-standard'),
  {
    plugins: {
      perfectionist: eslintPluginPerfectionist
    },
    rules: {
      'perfectionist/sort-imports': [
        'error',
        {
          groups: [
            'type-import',
            ['value-builtin', 'value-external'],
            'type-internal',
            'value-internal',
            ['type-parent', 'type-sibling', 'type-index'],
            ['value-parent', 'value-sibling', 'value-index'],
            'ts-equals-import',
            'unknown'
          ],
          ignoreCase: true,
          internalPattern: ['^@/.+'],
          newlinesBetween: 1,
          order: 'asc',
          type: 'alphabetical'
        }
      ],
      'perfectionist/sort-object-types': [
        'error',
        {
          ignoreCase: true,
          newlinesBetween: 'ignore',
          order: 'asc',
          type: 'alphabetical'
        }
      ],
      'perfectionist/sort-objects': [
        'error',
        {
          ignoreCase: true,
          newlinesBetween: 'ignore',
          order: 'asc',
          type: 'alphabetical'
        }
      ]
    }
  },
  {
    files: ['**/*.ts', '**/*.astro'],
    rules: {
      indent: 'off',
      'no-unused-expressions': 'off',
      'no-unused-vars': 'off',
      // Standard only warns about `var`, and the TypeScript list applies these three rules to no Astro file.
      'no-var': 'error',
      'prefer-rest-params': 'error',
      'prefer-spread': 'error',
      'space-before-function-paren': 'off'
    }
  },
  {
    files: ['**/*.astro'],
    rules: {
      // Astro reads the type `Props` itself, so nothing in the file has to use it.
      '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^Props$' }]
    }
  },
  {
    files: ['src/**/*.astro'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [sharedUiImports] }]
    }
  },
  {
    files: ['src/shared/ui/**/*.astro'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [sharedUiImports, siblingUiImports] }]
    }
  }
])
