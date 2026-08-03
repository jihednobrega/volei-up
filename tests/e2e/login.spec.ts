import { expect, test } from '@playwright/test'

/**
 * =============================================================================
 * ENTRADA NO SISTEMA — US-01
 * =============================================================================
 *
 * ⚠️ Este arquivo existe por causa de um defeito real, e é o único tipo de
 * verificação que o pegaria.
 *
 * A política de conteúdo declarava `script-src 'self'` sem nonce. O Next.js
 * injeta scripts **inline** para iniciar a hidratação, e o navegador os
 * bloqueava — deixando **a aplicação inteira sem interatividade**. Nenhum
 * botão, nenhum formulário, em tela alguma.
 *
 * Nada mais pegava:
 *
 *   tsc            os tipos estão certos
 *   582 testes     rodam em jsdom, sem CSP
 *   next build     compila normalmente
 *   curl           o servidor autentica sem problema
 *
 * Só um navegador real, com os cabeçalhos reais, reproduz.
 * =============================================================================
 */

test('o botao Entrar dispara o envio e autentica', async ({ page }) => {
  const consoleErrors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })

  await page.goto('/login')

  await page.getByTestId('signin-form-email-input').fill('sweep-owner@qa.local')
  await page.getByTestId('signin-form-password-input').fill('VarreduraQA2026!')
  await page.getByTestId('signin-form-submit-button').click()

  // Sai da tela de entrada: o envio aconteceu de verdade.
  await expect(page).not.toHaveURL(/\/login/, { timeout: 20_000 })

  // ⚠️ A verificação que trava o defeito. Se alguém voltar a declarar a CSP
  // sem nonce, ela reaparece aqui — e em nenhum outro lugar.
  const blocked = consoleErrors.filter((e) => /Content Security Policy/i.test(e))
  expect(blocked, `CSP bloqueou: ${blocked.join(' | ')}`).toEqual([])
})

test('a senha nunca vai para a URL', async ({ page }) => {
  await page.goto('/login')

  await page.getByTestId('signin-form-email-input').fill('sweep-owner@qa.local')
  await page.getByTestId('signin-form-password-input').fill('VarreduraQA2026!')
  await page.getByTestId('signin-form-submit-button').click()
  await page.waitForTimeout(3_000)

  // ⚠️ Sem hidratação, o formulário caía em envio nativo por GET e a senha
  // aparecia na barra de endereço — indo parar no histórico do navegador e em
  // qualquer registro de acesso pelo caminho.
  expect(page.url()).not.toContain('password')
})

test('credencial errada devolve a mensagem generica', async ({ page }) => {
  // ⚠️ Tempo generoso, e o motivo importa: a RN-12 aplica atraso **progressivo**
  // por conta e por origem. Cada falha torna a seguinte mais lenta — e uma
  // suíte que erra a senha de propósito alimenta o próprio bloqueio.
  //
  // Não é lentidão a corrigir. É a proteção contra força bruta funcionando.
  test.setTimeout(90_000)

  // E-mail único por execução: mantém o contador **por conta** limpo, para o
  // teste medir a mensagem e não o acúmulo das execuções anteriores.
  const email = `inexistente-${Date.now()}@qa.local`

  await page.goto('/login')
  await page.getByTestId('signin-form-email-input').fill(email)
  await page.getByTestId('signin-form-password-input').fill('senha-errada')
  await page.getByTestId('signin-form-submit-button').click()

  // RN-09 e RN-10: e-mail inexistente e senha incorreta produzem exatamente a
  // mesma mensagem. Diferenciá-las revelaria quais e-mails existem.
  await expect(page.getByTestId('signin-form-error')).toContainText(
    'E-mail ou senha incorretos',
    { timeout: 60_000 },
  )
  await expect(page).toHaveURL(/\/login/)
})
