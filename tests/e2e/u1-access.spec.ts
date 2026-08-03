import { expect, test } from '@playwright/test'

/**
 * Fluxos críticos da U1 — RNF-23, NFR-39.
 *
 * ⚠️ Requerem banco com massa de teste. Executados na fase de Build and Test.
 *
 * Contas esperadas na massa:
 *   E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD      dono, senha já trocada
 *   E2E_TEACHER_EMAIL / E2E_TEACHER_PASSWORD  professor, senha já trocada
 */

const OWNER_EMAIL = process.env['E2E_OWNER_EMAIL'] ?? 'dono@exemplo.com.br'
const OWNER_PASSWORD = process.env['E2E_OWNER_PASSWORD'] ?? ''
const TEACHER_EMAIL = process.env['E2E_TEACHER_EMAIL'] ?? 'professor@exemplo.com.br'
const TEACHER_PASSWORD = process.env['E2E_TEACHER_PASSWORD'] ?? ''

async function signIn(page: import('@playwright/test').Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByTestId('signin-form-email-input').fill(email)
  await page.getByTestId('signin-form-password-input').fill(password)
  await page.getByTestId('signin-form-submit-button').click()
}

test.describe('US-01 — Entrar no sistema', () => {
  test('rota protegida redireciona para a entrada', async ({ page }) => {
    await page.goto('/users')
    await expect(page).toHaveURL(/\/login/)
  })

  test('credenciais inválidas exibem mensagem genérica', async ({ page }) => {
    await signIn(page, 'inexistente@exemplo.com.br', 'senhaerrada123')

    const error = page.getByTestId('signin-form-error')
    await expect(error).toBeVisible()

    // RN-09: a mensagem não pode revelar qual dos dois falhou. Se algum dia
    // alguém "melhorar" a mensagem para ser mais útil, este teste falha.
    await expect(error).toHaveText('E-mail ou senha incorretos.')
  })

  test('a mensagem de erro é idêntica para e-mail inexistente e senha errada', async ({
    page,
  }) => {
    await signIn(page, 'inexistente@exemplo.com.br', 'senhaerrada123')
    const first = await page.getByTestId('signin-form-error').textContent()

    await page.goto('/login')
    await signIn(page, OWNER_EMAIL, 'senhaerradadeproposito')
    const second = await page.getByTestId('signin-form-error').textContent()

    expect(first).toBe(second)
  })

  test('dono entra e chega à tela inicial', async ({ page }) => {
    await signIn(page, OWNER_EMAIL, OWNER_PASSWORD)
    await expect(page.getByTestId('owner-panel')).toBeVisible()
  })
})

test.describe('US-03 — Restrição de acesso do professor', () => {
  test('professor não vê os itens de menu do dono', async ({ page }) => {
    await signIn(page, TEACHER_EMAIL, TEACHER_PASSWORD)

    await expect(page.getByTestId('teacher-panel')).toBeVisible()
    await expect(page.getByTestId('nav-users-link')).toHaveCount(0)
    await expect(page.getByTestId('nav-branches-link')).toHaveCount(0)
  })

  test('professor é barrado ao navegar direto para a gestão de acessos', async ({ page }) => {
    // ⚠️ Este é o teste que importa. Esconder o item de menu é conveniência;
    // a proteção real é a guarda no servidor, e é ela que se verifica aqui.
    await signIn(page, TEACHER_EMAIL, TEACHER_PASSWORD)
    await page.goto('/users')

    await expect(page.getByTestId('user-management')).toHaveCount(0)
  })

  test('professor é barrado ao navegar direto para a gestão de unidades', async ({ page }) => {
    await signIn(page, TEACHER_EMAIL, TEACHER_PASSWORD)
    await page.goto('/branches')

    await expect(page.getByTestId('branch-management')).toHaveCount(0)
  })
})

test.describe('US-02 — Gestão de acessos', () => {
  test('dono cadastra um professor', async ({ page }) => {
    await signIn(page, OWNER_EMAIL, OWNER_PASSWORD)
    await page.getByTestId('nav-users-link').click()

    await page.getByTestId('user-management-new-button').click()

    const unique = Date.now()
    await page.getByTestId('user-management-create-name-input').fill('Professor Teste')
    await page
      .getByTestId('user-management-create-email-input')
      .fill(`professor.${unique}@exemplo.com.br`)
    await page.getByTestId('user-management-create-password-input').fill('Quadra#8Teste')
    await page.getByTestId('user-management-create-submit-button').click()

    await expect(page.getByText('Professor Teste')).toBeVisible()
  })

  test('e-mail duplicado é recusado com mensagem específica', async ({ page }) => {
    await signIn(page, OWNER_EMAIL, OWNER_PASSWORD)
    await page.goto('/users')

    await page.getByTestId('user-management-new-button').click()
    await page.getByTestId('user-management-create-name-input').fill('Outro Nome')
    await page.getByTestId('user-management-create-email-input').fill(TEACHER_EMAIL)
    await page.getByTestId('user-management-create-password-input').fill('Quadra#8Teste')
    await page.getByTestId('user-management-create-submit-button').click()

    await expect(page.getByText('Já existe um acesso com esse e-mail.')).toBeVisible()
  })
})

test.describe('US-21 — Unidades', () => {
  test('com uma única unidade, o seletor não é renderizado', async ({ page }) => {
    // RF-58 e RN-47: a regra que protege a adoção. O elemento não existe no
    // DOM — não está escondido nem desabilitado.
    await signIn(page, OWNER_EMAIL, OWNER_PASSWORD)
    await expect(page.getByTestId('branch-selector-select')).toHaveCount(0)
  })

  test('a tela de unidades explica por que o recurso não aparece', async ({ page }) => {
    await signIn(page, OWNER_EMAIL, OWNER_PASSWORD)
    await page.goto('/branches')

    await expect(page.getByTestId('branch-management-single-notice')).toBeVisible()
  })
})

test.describe('Acessibilidade — NFR-47', () => {
  test('os alvos de toque respeitam o mínimo de 44px', async ({ page }) => {
    await page.goto('/login')

    for (const testId of [
      'signin-form-email-input',
      'signin-form-password-input',
      'signin-form-submit-button',
    ]) {
      const box = await page.getByTestId(testId).boundingBox()
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    }
  })

  test('a página não rola horizontalmente no celular', async ({ page }) => {
    await page.goto('/login')

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(overflows).toBe(false)
  })
})
