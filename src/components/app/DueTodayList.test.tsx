import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { DueTodayList } from './DueTodayList'
import type { DueToday } from '@/lib/actions/reports'

/**
 * =============================================================================
 * VENCIMENTOS DE HOJE — US-16
 * =============================================================================
 *
 * Três decisões travadas aqui:
 *
 *   1. A linha quitada **permanece**, marcada e sem botão (RN-143)
 *   2. Sem contato, o botão **leva à ficha** em vez de sumir (RN-152)
 *   3. A mensagem é **exibida antes** de abrir o WhatsApp
 * =============================================================================
 */

const billingLinkAction = vi.hoisted(() => vi.fn())
const push = vi.hoisted(() => vi.fn())

vi.mock('@/lib/actions/billing', () => ({ billingLinkAction }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }))

const open: DueToday = {
  enrollmentId: 'e1',
  studentId: 's1',
  studentName: 'Joãozinho',
  className: 'Intermediária',
  amount: 15000,
  settled: false,
  hasContact: true,
}

const settled: DueToday = { ...open, enrollmentId: 'e2', studentId: 's2', settled: true }
const noContact: DueToday = {
  ...open,
  enrollmentId: 'e3',
  studentId: 's3',
  studentName: 'Ana',
  hasContact: false,
}

beforeEach(() => {
  billingLinkAction.mockReset()
  push.mockReset()

  billingLinkAction.mockResolvedValue({
    ok: true,
    data: {
      url: 'https://wa.me/5511988887777?text=oi',
      recipientKind: 'GUARDIAN',
      recipientName: 'Maria',
      message: 'Olá! Mensalidade do Joãozinho, R$ 150,00.',
    },
  })
})

describe('DueTodayList', () => {
  it('mostra estado vazio quando não há vencimento', () => {
    render(<DueTodayList dues={[]} referenceMonth="2026-03" />)

    expect(screen.getByTestId('due-today-empty')).toBeInTheDocument()
  })

  it('lista nome, turma e valor', () => {
    render(<DueTodayList dues={[open]} referenceMonth="2026-03" />)

    const row = screen.getByTestId('due-today-row-e1')
    expect(row).toHaveTextContent('Joãozinho')
    expect(row).toHaveTextContent('Intermediária')
    expect(row).toHaveTextContent('150,00')
  })

  /**
   * ⚠️ RN-143 — a linha quitada continua na lista.
   *
   * Removê-la faria o dono se perguntar se esqueceu alguém, e conferir na mão
   * — que é o trabalho que o sistema veio eliminar.
   */
  it('mantém a linha quitada, marcada e sem botão de aviso', () => {
    render(<DueTodayList dues={[settled]} referenceMonth="2026-03" />)

    expect(screen.getByTestId('due-today-row-e2')).toBeInTheDocument()
    expect(screen.getByTestId('due-today-settled-e2')).toHaveTextContent('Pago')
    expect(screen.queryByTestId('due-today-notify-e2')).toBeNull()
  })

  /**
   * ⚠️ RN-152 — sem contato, há ação útil a tomar, e ela fica a um toque.
   *
   * É a exceção deliberada ao padrão da D-16: aqui o controle **existe**
   * porque leva a algum lugar. Esconder a linha faria o dono não saber que
   * precisa cobrar aquele aluno.
   */
  it('oferece caminho para a ficha quando falta telefone', async () => {
    const user = userEvent.setup()
    render(<DueTodayList dues={[noContact]} referenceMonth="2026-03" />)

    const button = screen.getByTestId('due-today-no-contact-e3')
    expect(button).toHaveTextContent('cadastrar')

    await user.click(button)
    expect(push).toHaveBeenCalledWith('/students/s3')
  })

  it('não oferece o botão de aviso sem contato', () => {
    render(<DueTodayList dues={[noContact]} referenceMonth="2026-03" />)

    expect(screen.queryByTestId('due-today-notify-e3')).toBeNull()
  })

  it('envia matrícula e mês ao pedir o aviso', async () => {
    const user = userEvent.setup()
    render(<DueTodayList dues={[open]} referenceMonth="2026-03" />)

    await user.click(screen.getByTestId('due-today-notify-e1'))

    const formData = billingLinkAction.mock.calls[0]?.[0] as FormData
    expect(formData.get('enrollmentId')).toBe('e1')
    expect(formData.get('referenceMonth')).toBe('2026-03')
  })

  /**
   * A mensagem é exibida antes de abrir o WhatsApp.
   *
   * Ela vai para a família em nome da escola — ainda mais na primeira vez,
   * quando o texto padrão nunca foi conferido pelo dono.
   */
  it('mostra a mensagem e o destinatário antes de abrir', async () => {
    const user = userEvent.setup()
    render(<DueTodayList dues={[open]} referenceMonth="2026-03" />)

    await user.click(screen.getByTestId('due-today-notify-e1'))

    expect(screen.getByTestId('due-today-preview-message')).toHaveTextContent('Joãozinho')
    expect(screen.getByTestId('due-today-preview-modal')).toHaveTextContent('Maria')
    expect(screen.getByTestId('due-today-preview-modal')).toHaveTextContent('responsável')
  })

  it('o botão de abrir aponta para o link montado no servidor', async () => {
    const user = userEvent.setup()
    render(<DueTodayList dues={[open]} referenceMonth="2026-03" />)

    await user.click(screen.getByTestId('due-today-notify-e1'))

    const link = screen.getByTestId('due-today-preview-open')
    expect(link).toHaveAttribute('href', 'https://wa.me/5511988887777?text=oi')
    // "Abrir", não "Enviar": quem envia é o dono, no aplicativo dele.
    expect(link).toHaveTextContent('Abrir')
  })

  it('leva à ficha quando a ação avisa que falta contato', async () => {
    const user = userEvent.setup()
    billingLinkAction.mockResolvedValue({
      ok: true,
      data: { kind: 'NO_CONTACT', studentId: 's9', studentName: 'Pedro' },
    })

    render(<DueTodayList dues={[open]} referenceMonth="2026-03" />)
    await user.click(screen.getByTestId('due-today-notify-e1'))

    expect(push).toHaveBeenCalledWith('/students/s9')
  })

  it('mostra falha da ação como erro', async () => {
    const user = userEvent.setup()
    billingLinkAction.mockResolvedValue({ ok: false, error: 'Matrícula não encontrada.' })

    render(<DueTodayList dues={[open]} referenceMonth="2026-03" />)
    await user.click(screen.getByTestId('due-today-notify-e1'))

    expect(screen.getByTestId('due-today-error')).toHaveTextContent('não encontrada')
  })

  it('nunca recebe matrícula isenta — a ausência é da consulta', () => {
    // O isento não chega até aqui (RN-147). Com a lista vazia, a tela mostra
    // o estado vazio, não uma linha em cinza.
    render(<DueTodayList dues={[]} referenceMonth="2026-03" />)

    expect(screen.queryByTestId('due-today-list')).toBeNull()
    expect(screen.getByTestId('due-today-empty')).toBeInTheDocument()
  })
})
