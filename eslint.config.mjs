import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FlatCompat } from '@eslint/eslintrc'

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
})

export default [
  ...compat.extends('next/core-web-vitals', 'next/typescript'),

  {
    ignores: ['.next/**', 'node_modules/**', 'coverage/**', 'playwright-report/**'],
  },

  {
    rules: {
      // Regras de domínio: dinheiro em centavos, sem ponto flutuante.
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.name='parseFloat']",
          message:
            'Valores monetários são inteiros em centavos (INV-04). Use parseCents de lib/domain/money.',
        },
        {
          selector: "MemberExpression[property.name='toFixed']",
          message:
            'Valores monetários são inteiros em centavos (INV-04). Use formatBRL de lib/domain/money.',
        },
      ],
    },
  },

  {
    /**
     * ⚠️ FRONTEIRA DO PRISMA.
     *
     * Somente `src/lib/db/**` importa o cliente. Esta regra transforma a
     * decisão de arquitetura em erro de lint, em vez de deixá-la depender de
     * revisão de código.
     */
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/lib/db/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@prisma/client',
              importNames: ['PrismaClient'],
              message:
                'Somente src/lib/db/ acessa o banco. Importe uma função de repositório.',
            },
          ],
        },
      ],
    },
  },
]
