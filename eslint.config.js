import { FlatCompat } from '@eslint/eslintrc'
import * as eslintParserAstro from 'astro-eslint-parser'
import eslintPluginAstro from 'eslint-plugin-astro'
import eslintPluginPerfectionist from 'eslint-plugin-perfectionist'
import eslintPluginTypeScript from 'typescript-eslint'

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname
})

export default [
  {
    ignores: ['dist/', '.astro/', '**/.astro/', 'src/env.d.ts', '.history/', './playwright-report/']
  },
  ...compat.extends('eslint-config-standard'),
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
    languageOptions: {
      parser: eslintPluginTypeScript.parser,
      parserOptions: {
        project: true
      }
    },
    plugins: {
      '@typescript-eslint': eslintPluginTypeScript.plugin
    },
    rules: {
      ...eslintPluginTypeScript.configs.recommended.rules,
      indent: 'off',
      'no-unused-vars': 'off',
      'space-before-function-paren': 'off'
    }
  },
  {
    files: ['**/*.astro'],
    languageOptions: {
      parser: eslintParserAstro,
      parserOptions: {
        parser: eslintPluginTypeScript.parser,
        project: true
      }
    },
    plugins: {
      astro: eslintPluginAstro
    },
    rules: {
      ...eslintPluginAstro.configs['flat/recommended'].rules
    }
  },
  {
    files: [
      'src/components/bookshelf/**/*.astro',
      'src/components/header/**/*.astro',
      'src/components/notes/**/*.astro',
      'src/pages/404.astro',
      'src/pages/\\[lang\\]/bookshelf.astro',
      'src/pages/\\[lang\\]/index.astro',
      'src/pages/\\[lang\\]/notes.astro',
      'src/pages/\\[lang\\]/notes/\\[note\\].astro',
      'src/pages/ru/404.astro'
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              message: 'This surface uses the design system. Import the component from @drimworks/ui.',
              regex: '(^|/)shared/ui/(?!avatar\\.astro$)'
            }
          ]
        }
      ]
    }
  }
]
