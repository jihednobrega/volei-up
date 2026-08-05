'use client'

import Link from 'next/link'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { StateIcon, MethodIcon } from '@/components/ui/StatusIcon'
import { Alert } from '@/components/ui/Alert'
import { ActionForm } from '@/components/ui/ActionForm'
import { Field } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { Money } from '@/components/ui/Money'
import { reversePaymentAction } from '@/lib/actions/payments'
import type { PaymentDetail } from '@/lib/db/payments'
import type { MonthSettlement } from '@/lib/actions/payments'

/**
 * =============================================================================
 * FICHA DO ALUNO — US-06
 * =============================================================================
 *
 * A tela em que o dono responde à família que questiona uma cobrança.
 *
 * Por isso ela mostra **tudo**, inclusive o que já foi desfeito: pagamento
 * estornado continua visível, marcado, com o motivo. Um histórico que se
 * reescreve não serve para responder pergunta nenhuma.
 *
 * Inclui matrículas **encerradas**, por exigência da história — o aluno pode
 * ter trocado de turma, e a cobrança questionada pode ser da anterior.
 * =============================================================================
 */

export interface EnrollmentHistory {
  readonly id: string
  readonly className: string
  readonly schedule: string
  readonly active: boolean
  readonly months: readonly MonthSettlement[]
}

interface StudentProfileProps {
  readonly student: { readonly id: string; readonly name: string; readonly active: boolean }
  readonly enrollments: readonly EnrollmentHistory[]
  readonly payments: readonly PaymentDetail[]
}

const METHOD_LABEL: Readonly<Record<string, string>> = {
  PIX: 'PIX',
  CASH: 'Dinheiro',
  CARD: 'Cartão',
  TRANSFER: 'Transferência',
}

const MONTH_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const DATE_FORMATTER = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' })

export function StudentProfile({ student, enrollments, payments }: StudentProfileProps) {
  const router = useRouter()
  const [reversing, setReversing] = useState<PaymentDetail | null>(null)
  const [error, setError] = useState<string | undefined>(undefined)
  const [isPending, startTransition] = useTransition()

  const fees = payments.filter((payment) => payment.type === 'ENROLLMENT_FEE')
  const monthly = payments.filter((payment) => payment.type === 'MONTHLY_FEE')

  function submitReversal(formData: FormData) {
    setError(undefined)
    startTransition(async () => {
      const result = await reversePaymentAction(formData)

      if (!result.ok) {
        setError(result.error)
        return
      }

      setReversing(null)
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-section" data-testid="student-profile">
      <header className="flex flex-col gap-1">
        <Link href="/students" className="text-sm text-on-surface-muted underline">
          Voltar para alunos
        </Link>
        <h1 className="text-title font-bold text-on-surface">
          {student.name}
          {!student.active && (
            <Badge className="ml-2" data-testid="student-profile-badge">inativo</Badge>
          )}
        </h1>
      </header>

      {/* ---- Situação por mês, por matrícula ---- */}
      {enrollments.map((enrollment) => (
        <section
          key={enrollment.id}
          className="flex flex-col gap-2"
          data-testid={`student-profile-enrollment-${enrollment.id}`}
        >
          <h2 className="text-section font-bold text-on-surface">
            {enrollment.className}
            {!enrollment.active && (
              <Badge className="ml-2" data-testid="student-profile-badge-2">encerrada</Badge>
            )}
          </h2>
          <p className="text-sm text-on-surface-muted">{enrollment.schedule}</p>

          <ul className="flex flex-col gap-1">
            {enrollment.months.map((month) => (
              <li
                key={month.month.toISOString()}
                className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
                data-testid={`student-profile-month-${enrollment.id}-${month.month.toISOString().slice(0, 7)}`}
              >
                <span className="text-on-surface">{formatMonth(month.month)}</span>
                <SettlementLabel month={month} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      {/* ---- Taxa de matrícula, separada ---- */}
      <section className="flex flex-col gap-2">
        <h2 className="text-section font-bold text-on-surface">Taxa de matrícula</h2>

        {fees.length === 0 ? (
          <EmptyState
            title="Taxa não registrada"
            description="A taxa de entrada deste aluno ainda não foi lançada."
            data-testid="student-profile-fee-empty"
          />
        ) : (
          <ul className="flex flex-col gap-1" data-testid="student-profile-fees">
            {fees.map((fee) => (
              <PaymentRow
                key={fee.id}
                payment={fee}
                onReverse={() => setReversing(fee)}
                showMonth={false}
              />
            ))}
          </ul>
        )}
      </section>

      {/* ---- Pagamentos ---- */}
      <section className="flex flex-col gap-2">
        <h2 className="text-section font-bold text-on-surface">Pagamentos</h2>

        {error !== undefined && reversing === null && (
          <Alert data-testid="student-profile-error">{error}</Alert>
        )}

        {monthly.length === 0 ? (
          <EmptyState
            title="Nenhum pagamento registrado"
            description="Os pagamentos lançados para este aluno aparecem aqui."
            data-testid="student-profile-payments-empty"
          />
        ) : (
          <ul className="flex flex-col gap-1" data-testid="student-profile-payments">
            {monthly.map((payment) => (
              <PaymentRow
                key={payment.id}
                payment={payment}
                onReverse={() => setReversing(payment)}
                showMonth
              />
            ))}
          </ul>
        )}
      </section>

      {/* ---- Estorno ---- */}
      <Modal
        open={reversing !== null}
        title="Estornar pagamento"
        onClose={() => setReversing(null)}
        data-testid="student-profile-reversal-modal"
      >
        {reversing !== null && (
          <ActionForm
            action={(formData) => {
              formData.set('paymentId', reversing.id)
              return submitReversal(formData)
            }}
            className="flex flex-col gap-4"
            noValidate
          >
            <p className="text-on-surface">
              <strong>
                <Money cents={reversing.amount} data-testid="student-profile-reversal-amount" />
              </strong>
              {reversing.referenceMonth !== null && ` · ${formatMonth(reversing.referenceMonth)}`}
              {` · recebido em ${DATE_FORMATTER.format(reversing.paidAt)}`}
            </p>

            {/*
              O texto explica o que acontece, porque "estornar" não é palavra
              do vocabulário de quem vem da planilha.
            */}
            <p className="text-sm text-on-surface-muted">
              O lançamento continua no histórico, marcado como estornado, e sai das somas. Nada é
              apagado.
            </p>

            <Field
              label="Motivo"
              name="reason"
              required
              disabled={isPending}
              hint="É o que explica este estorno daqui a seis meses."
              data-testid="student-profile-reversal-reason"
            />

            {error !== undefined && (
              <Alert data-testid="student-profile-error-2">{error}</Alert>
            )}

            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                fullWidth
                onClick={() => setReversing(null)}
                data-testid="student-profile-reversal-cancel"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="danger"
                fullWidth
                disabled={isPending}
                data-testid="student-profile-reversal-confirm"
              >
                {isPending ? 'Salvando…' : 'Estornar'}
              </Button>
            </div>
          </ActionForm>
        )}
      </Modal>
    </div>
  )
}

/**
 * ⚠️ O mês parcial mostra **o valor que falta**, não a palavra "parcial".
 *
 * "Parcial" obriga o dono a abrir para descobrir quanto falta. O valor
 * responde na própria lista, que é onde ele está olhando.
 */
/**
 * ⚠️ O ícone acompanha o texto, nunca o substitui (WCAG SC 1.4.1).
 *
 * "Pago", "Faltam R$ 50,00" e "Em aberto" continuam escritos por extenso. O
 * ícone só acelera o reconhecimento numa coluna de doze meses — quem lê por
 * áudio, quem não distingue cor e quem está sob sol forte recebem a mesma
 * informação pelo texto.
 */
function SettlementLabel({ month }: { readonly month: MonthSettlement }) {
  if (month.settlement === 'SETTLED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-success">
        <StateIcon state="settled" />
        Pago
      </span>
    )
  }

  if (month.settlement === 'PARTIAL') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-warning">
        <StateIcon state="partial" />
        Faltam{' '}
        <Money
          cents={month.remaining}
          tone="pending"
          data-testid={`student-profile-remaining-${month.month.toISOString().slice(0, 7)}`}
        />
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-on-surface-muted">
      <StateIcon state="open" />
      Em aberto
    </span>
  )
}

function PaymentRow({
  payment,
  onReverse,
  showMonth,
}: {
  readonly payment: PaymentDetail
  readonly onReverse: () => void
  readonly showMonth: boolean
}) {
  const isReversed = payment.reversedAt !== null

  return (
    <li
      className={[
        'flex flex-col gap-2 rounded-lg border border-border px-4 py-3',
        isReversed ? 'opacity-70' : '',
      ].join(' ')}
      data-testid={`student-profile-payment-${payment.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <Money
            cents={payment.amount}
            size="figure"
            className={isReversed ? 'line-through' : ''}
            data-testid={`student-profile-payment-amount-${payment.id}`}
          />

          <span className="inline-flex items-center gap-1.5 text-sm text-on-surface-muted">
            {showMonth && payment.referenceMonth !== null
              ? `${formatMonth(payment.referenceMonth)} · `
              : ''}
            {DATE_FORMATTER.format(payment.paidAt)} ·<MethodIcon method={payment.method} />
            {METHOD_LABEL[payment.method]}
          </span>

          <span className="text-sm text-on-surface-muted">{payment.className}</span>
        </div>

        {!isReversed && (
          <Button
            type="button"
            variant="ghost"
            onClick={onReverse}
            data-testid={`student-profile-reverse-${payment.id}`}
          >
            Estornar
          </Button>
        )}
      </div>

      {isReversed && (
        <p
          className="rounded bg-surface-muted px-3 py-2 text-sm text-on-surface"
          data-testid={`student-profile-reversal-note-${payment.id}`}
        >
          Estornado: {payment.reversalReason}
        </p>
      )}
    </li>
  )
}

function formatMonth(value: Date): string {
  const text = MONTH_FORMATTER.format(value)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

