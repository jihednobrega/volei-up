import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.{test,spec}.{ts,tsx}',
        'src/**/*.d.ts',
        // Utilitário de teste (geradores PBT-07), não código de produção.
        'src/lib/domain/generators.ts',
      ],
      thresholds: {
        // NFR-34: cobertura mínima global.
        lines: 70,
        functions: 70,
        branches: 70,
        statements: 70,

        // NFR-35: a camada de domínio concentra toda a regra de negócio
        // e todo o cálculo monetário. Cobertura parcial ali significa
        // regra de negócio não testada.
        'src/lib/domain/**': {
          lines: 100,
          functions: 100,
          branches: 100,
          statements: 100,
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
