import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { PaymentLauncher, type PayableStudent } from './PaymentLauncher'

/**
 * =============================================================================
 * LANÇAMENTO DE PAGAMENTO — US-14
 * =============================================================================
 *
 * Três decisões travadas aqui, todas fáceis de desfazer sem perceber:
 *
 *   1. Sem seletor de matrícula quando há uma só (D-16)
 *   2. O aviso de mês quitado avisa; o de mês parcial não existe
 *   3. As duas confirmações partem falsas
 * =============================================================================
 */

const recordPaymentAction = vi.hoisted(() => vi.fn())
const firstOpenMonthAction = vi.hoisted(() => vi.fn())
const push = vi.hoisted(() => vi.fn())

vi.mock('@/lib/actions/payments', () => ({ recordPaymentAction, firstOpenMonthAction }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
}))

const oneEnrollment: PayableStudent = {
  id: 's1',
  name: 'Joãozinho',
  enrollments: [{ id: 'e1', className: 'Intermediária', schedule: '19h às 20h30' }],
}

const twoEnrollments: PayableStudent = {
  id: 's2',
  name: 'Maria',
  enrollments: [
    { id: 'e2', className: 'Intermediária', schedule: '19h às 20h30' },
    { id: 'e3', className: 'Avançada', schedule: '20h30 às 22h' },
  ],
}

function renderLauncher(students: readonly PayableStudent[] = [oneEnrollment, twoEnrollments]) {
  render(<PaymentLauncher students={students} lastMethod="PIX" />)
}

beforeEach(() => {
  recordPaymentAction.mockReset()
  firstOpenMonthAction.mockReset()
  push.mockReset()

  recordPaymentAction.mockResolvedValue({ ok: true, data: { id: 'p1' } })
  firstOpenMonthAction.mockResolvedValue({
    ok: true,
    data: new Date(Date.UTC(2026, 2, 1, 12)),
  })
})

describe('PaymentLauncher — escolha do aluno', () => {
  it('lista os alunos e filtra por nome', async () => {
    const user = userEvent.setup()
    renderLauncher()

    expect(screen.getByTestId('payment-launcher-student-s1')).toBeInTheDocument()

    await user.type(screen.getByTestId('payment-launcher-search'), 'maria')

    expect(screen.queryByTestId('payment-launcher-student-s1')).toBeNull()
    expect(screen.getByTestId('payment-launcher-student-s2')).toBeInTheDocument()
  })

  it('encontra o aluno mesmo sem acento', async () => {
    const user = userEvent.setup()
    renderLauncher()

    await user.type(screen.getByTestId('payment-launcher-search'), 'joaozinho')

    expect(screen.getByTestId('payment-launcher-student-s1')).toBeInTheDocument()
  })
})

describe('PaymentLauncher — seletor de matrícula', () => {
  /**
   * ⚠️ A verificação que protege o caminho de três toques.
   *
   * Com uma matrícula só, o seletor **não está no DOM** — não aparece
   * desabilitado nem pré-selecionado. Um controle com uma única opção é uma
   * decisão sem decisão a tomar, e um toque a mais.
   */
  it('não existe seletor quando o aluno tem uma matrícula só', async () => {
    const user = userEvent.setup()
    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s1'))

    expect(screen.queryByTestId('payment-launcher-enrollment-select')).toBeNull()
    // A turma continua visível como informação, sem ser um controle.
    expect(screen.getByTestId('payment-launcher-class')).toHaveTextContent('Intermediária')
  })

  it('exibe o seletor quando o aluno tem duas matrículas', async () => {
    const user = userEvent.setup()
    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s2'))

    expect(screen.getByTestId('payment-launcher-enrollment-select')).toBeInTheDocument()
  })

  it('não permite confirmar sem escolher a matrícula', async () => {
    const user = userEvent.setup()
    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s2'))

    expect(screen.getByTestId('payment-launcher-submit')).toBeDisabled()
  })
})

describe('PaymentLauncher — preenchimento automático', () => {
  it('sugere o primeiro mês em aberto, não o mês corrente', async () => {
    const user = userEvent.setup()
    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s1'))

    expect(firstOpenMonthAction).toHaveBeenCalledWith('e1', expect.any(Date))
    expect(screen.getByTestId('payment-launcher-month')).toHaveValue('2026-03')
  })

  it('usa a última forma de pagamento como padrão', async () => {
    const user = userEvent.setup()
    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s1'))

    expect(screen.getByTestId('payment-launcher-method')).toHaveValue('PIX')
  })

  it('usa seletor de mês, não de data', async () => {
    const user = userEvent.setup()
    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s1'))

    // Um seletor de data obrigaria a escolher um dia que não significa nada.
    expect(screen.getByTestId('payment-launcher-month')).toHaveAttribute('type', 'month')
  })
})

describe('PaymentLauncher — avisos', () => {
  it('envia as duas confirmações falsas por padrão', async () => {
    const user = userEvent.setup()
    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s1'))
    await user.type(screen.getByTestId('payment-launcher-amount-input'), '150,00')
    await user.click(screen.getByTestId('payment-launcher-submit'))

    const formData = recordPaymentAction.mock.calls[0]?.[0] as FormData
    expect(formData.get('confirmSettled')).toBe('false')
    expect(formData.get('confirmBeforeCutoff')).toBe('false')
  })

  it('apresenta o mês quitado como aviso, com caminho para seguir', async () => {
    const user = userEvent.setup()
    recordPaymentAction.mockResolvedValue({
      ok: true,
      data: {
        kind: 'ALREADY_SETTLED',
        referenceMonth: new Date(Date.UTC(2026, 2, 1, 12)),
        alreadyReceived: 15000,
        amountInForce: 15000,
      },
    })

    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s1'))
    await user.type(screen.getByTestId('payment-launcher-amount-input'), '150,00')
    await user.click(screen.getByTestId('payment-launcher-submit'))

    expect(screen.getByTestId('payment-launcher-warning-confirm')).toBeInTheDocument()
    // Aviso, não erro — e nada foi gravado ainda.
    expect(screen.queryByTestId('payment-launcher-error')).toBeNull()
    expect(push).not.toHaveBeenCalled()
  })

  it('reenvia com a confirmação de mês quitado', async () => {
    const user = userEvent.setup()
    recordPaymentAction.mockResolvedValueOnce({
      ok: true,
      data: {
        kind: 'ALREADY_SETTLED',
        referenceMonth: new Date(Date.UTC(2026, 2, 1, 12)),
        alreadyReceived: 15000,
        amountInForce: 15000,
      },
    })
    recordPaymentAction.mockResolvedValueOnce({ ok: true, data: { id: 'p1' } })

    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s1'))
    await user.type(screen.getByTestId('payment-launcher-amount-input'), '150,00')
    await user.click(screen.getByTestId('payment-launcher-submit'))
    await user.click(screen.getByTestId('payment-launcher-warning-confirm'))

    const second = recordPaymentAction.mock.calls[1]?.[0] as FormData
    expect(second.get('confirmSettled')).toBe('true')
    // A outra confirmação continua falsa: confirmar um aviso não confirma o
    // outro.
    expect(second.get('confirmBeforeCutoff')).toBe('false')
  })

  it('confirma o aviso de corte na bandeira certa', async () => {
    const user = userEvent.setup()
    recordPaymentAction.mockResolvedValueOnce({
      ok: true,
      data: {
        kind: 'BEFORE_CUTOFF',
        referenceMonth: new Date(Date.UTC(2026, 1, 1, 12)),
        cutoffDate: new Date(Date.UTC(2026, 2, 1, 12)),
      },
    })
    recordPaymentAction.mockResolvedValueOnce({ ok: true, data: { id: 'p1' } })

    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s1'))
    await user.type(screen.getByTestId('payment-launcher-amount-input'), '150,00')
    await user.click(screen.getByTestId('payment-launcher-submit'))
    await user.click(screen.getByTestId('payment-launcher-warning-confirm'))

    const second = recordPaymentAction.mock.calls[1]?.[0] as FormData
    expect(second.get('confirmBeforeCutoff')).toBe('true')
    expect(second.get('confirmSettled')).toBe('false')
  })

  it('permite revisar em vez de confirmar', async () => {
    const user = userEvent.setup()
    recordPaymentAction.mockResolvedValue({
      ok: true,
      data: {
        kind: 'ALREADY_SETTLED',
        referenceMonth: new Date(Date.UTC(2026, 2, 1, 12)),
        alreadyReceived: 15000,
        amountInForce: 15000,
      },
    })

    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s1'))
    await user.type(screen.getByTestId('payment-launcher-amount-input'), '150,00')
    await user.click(screen.getByTestId('payment-launcher-submit'))
    await user.click(screen.getByTestId('payment-launcher-warning-cancel'))

    expect(screen.getByTestId('payment-launcher-form')).toBeInTheDocument()
  })

  it('mostra a falha da ação como erro', async () => {
    const user = userEvent.setup()
    recordPaymentAction.mockResolvedValue({
      ok: false,
      error: 'A taxa de matrícula deste aluno já foi registrada.',
    })

    renderLauncher()

    await user.click(screen.getByTestId('payment-launcher-student-s1'))
    await user.type(screen.getByTestId('payment-launcher-amount-input'), '150,00')
    await user.click(screen.getByTestId('payment-launcher-submit'))

    expect(screen.getByTestId('payment-launcher-error')).toHaveTextContent('já foi registrada')
  })
})
