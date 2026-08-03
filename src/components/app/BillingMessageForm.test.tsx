import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { BillingMessageForm } from './BillingMessageForm'
import { DEFAULT_BILLING_MESSAGE } from '@/lib/domain/billing'

/**
 * =============================================================================
 * TEXTO DA COBRANÇA — US-16, Q1=C
 * =============================================================================
 *
 * A pré-visualização é o que **substitui a validação de marcadores**. Em vez
 * de recusar `{Aluno}` escrito errado, a tela mostra o resultado e o dono
 * corrige sozinho ao ver o marcador literal na frase (RN-154).
 * =============================================================================
 */

const saveBillingTemplateAction = vi.hoisted(() => vi.fn())
const defaultBillingTemplateAction = vi.hoisted(() => vi.fn())

vi.mock('@/lib/actions/billing', () => ({
  saveBillingTemplateAction,
  defaultBillingTemplateAction,
}))

beforeEach(() => {
  saveBillingTemplateAction.mockReset()
  defaultBillingTemplateAction.mockReset()

  saveBillingTemplateAction.mockResolvedValue({ ok: true, data: undefined })
  defaultBillingTemplateAction.mockResolvedValue({ ok: true, data: DEFAULT_BILLING_MESSAGE })
})

describe('BillingMessageForm', () => {
  it('carrega o texto atual', () => {
    render(<BillingMessageForm initialBody="Olá {aluno}, tudo certo?" />)

    expect(screen.getByTestId('billing-message-input')).toHaveValue('Olá {aluno}, tudo certo?')
  })

  it('lista os marcadores disponíveis', () => {
    render(<BillingMessageForm initialBody={DEFAULT_BILLING_MESSAGE} />)

    const markers = screen.getByTestId('billing-message-markers')
    for (const marker of ['{aluno}', '{valor}', '{vencimento}', '{turma}', '{mes}']) {
      expect(markers).toHaveTextContent(marker)
    }
  })

  it('substitui os marcadores na pré-visualização', () => {
    render(<BillingMessageForm initialBody="Olá {aluno}, são {valor}." />)

    const preview = screen.getByTestId('billing-message-preview')
    expect(preview).toHaveTextContent('Joãozinho')
    expect(preview).toHaveTextContent('150,00')
    expect(preview).not.toHaveTextContent('{aluno}')
  })

  it('atualiza a pré-visualização a cada tecla', async () => {
    const user = userEvent.setup()
    render(<BillingMessageForm initialBody="" />)

    // ⚠️ `{{` é como o userEvent escreve uma chave literal: sozinha, `{`
    // inicia um descritor de tecla e o marcador nunca chegaria ao campo.
    await user.type(screen.getByTestId('billing-message-input'), 'Oi {{turma}')

    expect(screen.getByTestId('billing-message-preview')).toHaveTextContent('Intermediária')
  })

  /**
   * ⚠️ A verificação que substitui a validação.
   *
   * Marcador escrito errado **não é recusado** — aparece literal na
   * pré-visualização, e é assim que o dono percebe (RN-154).
   */
  it('mostra marcador desconhecido literal, em vez de recusar', async () => {
    const user = userEvent.setup()
    render(<BillingMessageForm initialBody="" />)

    await user.type(screen.getByTestId('billing-message-input'), 'Olá {{Aluno}')

    // Nenhum erro, e o texto sai como foi escrito.
    expect(screen.queryByTestId('billing-message-error')).toBeNull()
    expect(screen.getByTestId('billing-message-preview')).toHaveTextContent('{Aluno}')
  })

  it('salva o texto digitado', async () => {
    const user = userEvent.setup()
    render(<BillingMessageForm initialBody="Olá {aluno}, mensalidade de {valor}." />)

    await user.click(screen.getByTestId('billing-message-submit'))

    const formData = saveBillingTemplateAction.mock.calls[0]?.[0] as FormData
    expect(formData.get('body')).toBe('Olá {aluno}, mensalidade de {valor}.')
  })

  it('confirma o salvamento', async () => {
    const user = userEvent.setup()
    render(<BillingMessageForm initialBody={DEFAULT_BILLING_MESSAGE} />)

    await user.click(screen.getByTestId('billing-message-submit'))

    expect(screen.getByTestId('billing-message-saved')).toBeInTheDocument()
  })

  /**
   * "Restaurar padrão" devolve o texto ao campo **sem gravar**.
   *
   * O dono ainda precisa salvar, e assim vê o que vai gravar antes de gravar.
   */
  it('restaura o padrão no campo, sem salvar', async () => {
    const user = userEvent.setup()
    render(<BillingMessageForm initialBody="texto qualquer que o dono escreveu" />)

    await user.click(screen.getByTestId('billing-message-restore'))

    expect(screen.getByTestId('billing-message-input')).toHaveValue(DEFAULT_BILLING_MESSAGE)
    expect(saveBillingTemplateAction).not.toHaveBeenCalled()
  })

  it('mostra a falha da ação', async () => {
    const user = userEvent.setup()
    saveBillingTemplateAction.mockResolvedValue({
      ok: false,
      error: 'A mensagem está curta demais.',
    })

    render(<BillingMessageForm initialBody="oi" />)
    await user.click(screen.getByTestId('billing-message-submit'))

    expect(screen.getByTestId('billing-message-error')).toHaveTextContent('curta demais')
  })
})
