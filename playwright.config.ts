import { defineConfig, devices } from '@playwright/test'

/**
 * Testes end-to-end — RNF-23, NFR-39.
 *
 * Executados na fase de Build and Test, contra o ambiente de homologação ou
 * uma instância local com banco de teste.
 *
 * O projeto padrão é **celular**, não desktop: é o dispositivo real de uso
 * (NFR-46). Testar apenas em desktop deixaria passar problemas de alvo de
 * toque e de layout estreito, que são justamente os que afetam o usuário.
 */

const isCI = process.env['CI'] !== undefined

/**
 * ⚠️ Propriedades condicionais entram por **espalhamento**, nunca como
 * `undefined`.
 *
 * Com `exactOptionalPropertyTypes`, atribuir `undefined` a uma propriedade
 * opcional é diferente de omiti-la — e o tipo do Playwright aceita apenas a
 * omissão. Vale para `webServer` e para `workers`.
 */
const workers = isCI ? { workers: 1 } : {}

/** Servidor local, apenas quando não há URL externa apontada. */
const webServer =
  process.env['E2E_BASE_URL'] === undefined
    ? {
        webServer: {
          command: 'pnpm build && pnpm start',
          url: 'http://localhost:3000',
          reuseExistingServer: !isCI,
          timeout: 180_000,
        },
      }
    : {}

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  ...workers,
  reporter: isCI ? 'github' : 'list',

  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },

  projects: [
    {
      name: 'celular',
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  ...webServer,
})
