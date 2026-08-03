import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { EnrollmentModal, type EnrollableClass } from './EnrollmentModal'

/**
 * =============================================================================
 * RN-83 — O CONFLITO AVISA, NÃO BLOQUEIA
 * =============================================================================
 *
 * O teste que trava a decisão mais fácil de reverter sem perceber.
 *
 * Alguém revisando "conflito de horário" no futuro vai achar natural impedir a
 * matrícula. Parece rigor. Na prática, o dono sabe coisas que o sistema não
 * sabe — treino extra, reposição, quadra diferente — e ser barrado por uma
 * regra que não pode contornar é o tipo de coisa que faz alguém abandonar o
 * sistema e voltar para a planilha do Excel.
 *
 * Se a ação passar a devolver conflito como falha, os testes abaixo falham.
 * =============================================================================
 */

const enrollStudentAction = vi.hoisted(() => vi.fn())

vi.mock('@/lib/actions/enrollments', () => ({ enrollStudentAction }))

const intermediate: EnrollableClass = {
  id: 'c1',
  name: 'Intermediária',
  schedule: '19h às 20h30',
  days: ['TUESDAY', 'THURSDAY'],
  prices: [
    { dayCount: 1, amount: 12000 },
    { dayCount: 2, amount: 18000 },
  ],
}

const beginner: EnrollableClass = {
  id: 'c2',
  name: 'Iniciante',
  schedule: '18h às 19h',
  days: ['MONDAY'],
  prices: [{ dayCount: 1, amount: 10000 }],
}

const classes: readonly EnrollableClass[] = [intermediate, beginner]

const student = { id: 's1', name: 'Joãozinho' }

function renderModal() {
  const onEnrolled = vi.fn()
  render(
    <EnrollmentModal
      open
      student={student}
      classes={classes}
      onClose={vi.fn()}
      onEnrolled={onEnrolled}
    />,
  )
  return { onEnrolled }
}

beforeEach(() => {
  enrollStudentAction.mockReset()
  enrollStudentAction.mockResolvedValue({ ok: true, data: { id: 'e1' } })
})

describe('EnrollmentModal', () => {
  it('não oferece dias antes de a turma ser escolhida', () => {
    renderModal()

    expect(screen.queryByTestId('enrollment-modal-days')).toBeNull()
  })

  it('oferece apenas os dias da turma escolhida', async () => {
    const user = userEvent.setup()
    renderModal()

    await user.selectOptions(screen.getByTestId('enrollment-modal-class-select'), 'c1')

    expect(screen.getByTestId('enrollment-modal-days-option-TUESDAY')).toBeInTheDocument()
    expect(screen.getByTestId('enrollment-modal-days-option-THURSDAY')).toBeInTheDocument()

    // A turma não treina segunda: o dia não existe na tela (INV-01).
    expect(screen.queryByTestId('enrollment-modal-days-option-MONDAY')).toBeNull()
  })

  it('limpa os dias ao trocar de turma', async () => {
    const user = userEvent.setup()
    renderModal()

    const select = screen.getByTestId('enrollment-modal-class-select')

    await user.selectOptions(select, 'c1')
    await user.click(screen.getByTestId('enrollment-modal-days-option-TUESDAY'))

    await user.selectOptions(select, 'c2')

    // Terça pertencia à turma anterior; mantê-la seria seleção inválida
    // invisível para o dono.
    expect(screen.getByTestId('enrollment-modal-days-input-MONDAY')).not.toBeChecked()
  })

  it('sugere o valor da tabela conforme a quantidade de dias', async () => {
    const user = userEvent.setup()
    renderModal()

    await user.selectOptions(screen.getByTestId('enrollment-modal-class-select'), 'c1')

    await user.click(screen.getByTestId('enrollment-modal-days-option-TUESDAY'))
    expect(screen.getByTestId('enrollment-modal-amount-input')).toHaveValue('120,00')

    await user.click(screen.getByTestId('enrollment-modal-days-option-THURSDAY'))
    expect(screen.getByTestId('enrollment-modal-amount-input')).toHaveValue('180,00')
  })

  it('deixa o valor em branco quando a tabela não cobre a quantidade escolhida', async () => {
    const user = userEvent.setup()
    render(
      <EnrollmentModal
        open
        student={student}
        classes={[{ ...intermediate, prices: [{ dayCount: 1, amount: 12000 }] }]}
        onClose={vi.fn()}
        onEnrolled={vi.fn()}
      />,
    )

    await user.selectOptions(screen.getByTestId('enrollment-modal-class-select'), 'c1')
    await user.click(screen.getByTestId('enrollment-modal-days-option-TUESDAY'))
    await user.click(screen.getByTestId('enrollment-modal-days-option-THURSDAY'))

    // Em branco, nunca zero: zero seria uma isenção registrada por engano.
    expect(screen.getByTestId('enrollment-modal-amount-input')).toHaveValue('')
    expect(screen.getByTestId('enrollment-modal-no-price')).toBeInTheDocument()
  })

  it('não permite enviar sem escolher ao menos um dia', async () => {
    const user = userEvent.setup()
    renderModal()

    await user.selectOptions(screen.getByTestId('enrollment-modal-class-select'), 'c1')

    expect(screen.getByTestId('enrollment-modal-submit-button')).toBeDisabled()
  })

  it('envia a confirmação de conflito como falsa por padrão', async () => {
    const user = userEvent.setup()
    renderModal()

    await user.selectOptions(screen.getByTestId('enrollment-modal-class-select'), 'c1')
    await user.click(screen.getByTestId('enrollment-modal-days-option-TUESDAY'))
    await user.click(screen.getByTestId('enrollment-modal-submit-button'))

    const formData = enrollStudentAction.mock.calls[0]?.[0] as FormData
    // Um formulário nunca pula o aviso da RN-83.
    expect(formData.get('confirmScheduleConflict')).toBe('false')
  })

  it('apresenta o conflito como aviso, não como erro', async () => {
    const user = userEvent.setup()
    enrollStudentAction.mockResolvedValue({
      ok: true,
      data: {
        kind: 'SCHEDULE_CONFLICT',
        conflicts: [{ className: 'Avançada', days: ['TUESDAY'] }],
      },
    })

    const { onEnrolled } = renderModal()

    await user.selectOptions(screen.getByTestId('enrollment-modal-class-select'), 'c1')
    await user.click(screen.getByTestId('enrollment-modal-days-option-TUESDAY'))
    await user.click(screen.getByTestId('enrollment-modal-submit-button'))

    const warning = screen.getByTestId('enrollment-modal-conflict')
    expect(warning).toHaveTextContent('Avançada')
    expect(warning).toHaveTextContent('Terça-feira')

    // Nada de mensagem de erro, e nada gravado ainda.
    expect(screen.queryByTestId('enrollment-modal-error')).toBeNull()
    expect(onEnrolled).not.toHaveBeenCalled()

    // E existe caminho para seguir mesmo assim.
    expect(screen.getByTestId('enrollment-modal-conflict-confirm-button')).toBeInTheDocument()
  })

  it('reenvia com a confirmação ao decidir matricular mesmo assim', async () => {
    const user = userEvent.setup()
    enrollStudentAction.mockResolvedValueOnce({
      ok: true,
      data: {
        kind: 'SCHEDULE_CONFLICT',
        conflicts: [{ className: 'Avançada', days: ['TUESDAY'] }],
      },
    })
    enrollStudentAction.mockResolvedValueOnce({ ok: true, data: { id: 'e1' } })

    const { onEnrolled } = renderModal()

    await user.selectOptions(screen.getByTestId('enrollment-modal-class-select'), 'c1')
    await user.click(screen.getByTestId('enrollment-modal-days-option-TUESDAY'))
    await user.click(screen.getByTestId('enrollment-modal-submit-button'))

    await user.click(screen.getByTestId('enrollment-modal-conflict-confirm-button'))

    const second = enrollStudentAction.mock.calls[1]?.[0] as FormData
    expect(second.get('confirmScheduleConflict')).toBe('true')
    // Os mesmos dados, não um segundo formulário a preencher.
    expect(second.get('studentId')).toBe('s1')
    expect(second.get('classId')).toBe('c1')
    expect(second.getAll('days')).toEqual(['TUESDAY'])

    expect(onEnrolled).toHaveBeenCalled()
  })

  it('permite voltar e revisar em vez de confirmar', async () => {
    const user = userEvent.setup()
    enrollStudentAction.mockResolvedValue({
      ok: true,
      data: {
        kind: 'SCHEDULE_CONFLICT',
        conflicts: [{ className: 'Avançada', days: ['TUESDAY'] }],
      },
    })

    renderModal()

    await user.selectOptions(screen.getByTestId('enrollment-modal-class-select'), 'c1')
    await user.click(screen.getByTestId('enrollment-modal-days-option-TUESDAY'))
    await user.click(screen.getByTestId('enrollment-modal-submit-button'))

    await user.click(screen.getByTestId('enrollment-modal-conflict-cancel-button'))

    expect(screen.queryByTestId('enrollment-modal-conflict')).toBeNull()
    expect(screen.getByTestId('enrollment-modal-class-select')).toBeInTheDocument()
  })

  it('mostra a falha da ação como erro', async () => {
    const user = userEvent.setup()
    enrollStudentAction.mockResolvedValue({
      ok: false,
      error: 'Este aluno já está matriculado nesta turma.',
    })

    renderModal()

    await user.selectOptions(screen.getByTestId('enrollment-modal-class-select'), 'c1')
    await user.click(screen.getByTestId('enrollment-modal-days-option-TUESDAY'))
    await user.click(screen.getByTestId('enrollment-modal-submit-button'))

    expect(screen.getByTestId('enrollment-modal-error')).toHaveTextContent('já está matriculado')
  })
})
