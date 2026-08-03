import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { StudentProfile, type EnrollmentHistory } from './StudentProfile'
import type { PaymentDetail } from '@/lib/db/payments'

/**
 * =============================================================================
 * FICHA DO ALUNO — US-06
 * =============================================================================
 *
 * A tela em que o dono responde à família. Duas decisões travadas:
 *
 *   1. O mês parcial mostra **o valor que falta**, não a palavra "parcial"
 *   2. Pagamento estornado **continua visível**, com o motivo
 * =============================================================================
 */

const reversePaymentAction = vi.hoisted(() => vi.fn())

vi.mock('@/lib/actions/payments', () => ({ reversePaymentAction }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

const student = { id: 's1', name: 'Joãozinho', active: true }

const march = new Date(Date.UTC(2026, 2, 1, 12))
const april = new Date(Date.UTC(2026, 3, 1, 12))

const enrollments: EnrollmentHistory[] = [
  {
    id: 'e1',
    className: 'Intermediária',
    schedule: '19h às 20h30',
    active: true,
    months: [
      { month: april, settlement: 'PARTIAL', remaining: 5000, amountInForce: 15000 },
      { month: march, settlement: 'SETTLED', remaining: 0, amountInForce: 15000 },
    ],
  },
]

function payment(overrides: Partial<PaymentDetail> = {}): PaymentDetail {
  return {
    id: 'p1',
    enrollmentId: 'e1',
    studentId: 's1',
    studentName: 'Joãozinho',
    classId: 'c1',
    className: 'Intermediária',
    type: 'MONTHLY_FEE',
    amount: 15000,
    paidAt: new Date(Date.UTC(2026, 2, 5, 12)),
    method: 'PIX',
    referenceMonth: march,
    reversedAt: null,
    reversalReason: null,
    note: null,
    ...overrides,
  }
}

beforeEach(() => {
  reversePaymentAction.mockReset()
  reversePaymentAction.mockResolvedValue({ ok: true, data: undefined })
})

describe('StudentProfile — situação por mês', () => {
  /**
   * ⚠️ "Parcial" obrigaria o dono a abrir para descobrir quanto falta. O valor
   * responde na própria lista, que é onde ele está olhando com a família ao
   * telefone.
   */
  it('mostra o valor que falta, não a palavra "parcial"', () => {
    render(<StudentProfile student={student} enrollments={enrollments} payments={[]} />)

    const row = screen.getByTestId('student-profile-month-e1-2026-04')
    expect(row).toHaveTextContent('Faltam')
    expect(row).toHaveTextContent('50,00')
    expect(row).not.toHaveTextContent('Parcial')
  })

  it('marca o mês quitado como pago', () => {
    render(<StudentProfile student={student} enrollments={enrollments} payments={[]} />)

    expect(screen.getByTestId('student-profile-month-e1-2026-03')).toHaveTextContent('Pago')
  })

  it('exibe matrícula encerrada com o rótulo, sem escondê-la', () => {
    // US-06: o histórico inclui matrículas encerradas — a cobrança
    // questionada pode ser da turma anterior.
    render(
      <StudentProfile
        student={student}
        enrollments={[{ ...enrollments[0]!, active: false }]}
        payments={[]}
      />,
    )

    expect(screen.getByTestId('student-profile-enrollment-e1')).toHaveTextContent('encerrada')
  })
})

describe('StudentProfile — estorno', () => {
  it('separa a taxa de matrícula das mensalidades', () => {
    render(
      <StudentProfile
        student={student}
        enrollments={enrollments}
        payments={[
          payment(),
          payment({ id: 'p2', type: 'ENROLLMENT_FEE', referenceMonth: null, amount: 10000 }),
        ]}
      />,
    )

    // RN-115: a taxa aparece em seção própria.
    expect(screen.getByTestId('student-profile-fees')).toHaveTextContent('100,00')
    expect(screen.getByTestId('student-profile-payments')).toHaveTextContent('150,00')
  })

  /**
   * ⚠️ RN-120 e RN-121 — o pagamento estornado **não some**.
   *
   * Um histórico que se reescreve não responde a pergunta nenhuma. Se alguém
   * trocar o estorno por exclusão, este teste falha.
   */
  it('mantém o pagamento estornado visível, com o motivo', () => {
    render(
      <StudentProfile
        student={student}
        enrollments={enrollments}
        payments={[
          payment({
            reversedAt: new Date(),
            reversalReason: 'lançado em duplicidade',
          }),
        ]}
      />,
    )

    expect(screen.getByTestId('student-profile-payment-p1')).toBeInTheDocument()
    expect(screen.getByTestId('student-profile-reversal-note-p1')).toHaveTextContent(
      'lançado em duplicidade',
    )
  })

  it('não oferece estorno em pagamento já estornado', () => {
    render(
      <StudentProfile
        student={student}
        enrollments={enrollments}
        payments={[payment({ reversedAt: new Date(), reversalReason: 'engano' })]}
      />,
    )

    expect(screen.queryByTestId('student-profile-reverse-p1')).toBeNull()
  })

  it('exige o motivo do estorno', async () => {
    const user = userEvent.setup()
    render(
      <StudentProfile student={student} enrollments={enrollments} payments={[payment()]} />,
    )

    await user.click(screen.getByTestId('student-profile-reverse-p1'))

    // O motivo é o que explica este estorno daqui a seis meses.
    expect(screen.getByTestId('student-profile-reversal-reason')).toBeRequired()
  })

  it('envia o identificador e o motivo ao estornar', async () => {
    const user = userEvent.setup()
    render(
      <StudentProfile student={student} enrollments={enrollments} payments={[payment()]} />,
    )

    await user.click(screen.getByTestId('student-profile-reverse-p1'))
    await user.type(screen.getByTestId('student-profile-reversal-reason'), 'lançado em dobro')
    await user.click(screen.getByTestId('student-profile-reversal-confirm'))

    const formData = reversePaymentAction.mock.calls[0]?.[0] as FormData
    expect(formData.get('paymentId')).toBe('p1')
    expect(formData.get('reason')).toBe('lançado em dobro')
  })
})
