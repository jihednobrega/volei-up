'use client'

import Link from 'next/link'

import { Alert } from '@/components/ui/Alert'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Money } from '@/components/ui/Money'
import { BillingReminderModal } from './BillingReminderModal'
import { useBillingReminder } from './useBillingReminder'
import type { DelinquentEntry } from '@/lib/actions/reports'

/**
 * Atrasados — US-16, US-18.
 *
 * Vencimentos de hoje (`DueTodayList`) mostra o que precisa de ação HOJE.
 * Esta lista mostra o que já devia ter sido resolvido e não foi — a mesma
 * consulta de inadimplência de Relatórios (`delinquencyAction`), só que
 * antecipada pra tela inicial, onde o dono já está todo dia.
 *
 * ⚠️ O botão "Avisar" é POR MÊS, não por aluno: um aluno pode ter dois meses
 * em aberto (RN-170), cada um com valor e data de vencimento próprios — o
 * link de cobrança (`billingLinkAction`) monta a mensagem a partir do mês de
 * referência, então cada mês pendente precisa do próprio aviso.
 */

const MONTH_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  timeZone: 'UTC',
})

interface OverdueListProps {
  readonly overdue: readonly DelinquentEntry[]
}

export function OverdueList({ overdue }: OverdueListProps) {
  const { preview, error, isPending, requestLink, closePreview } = useBillingReminder()

  if (overdue.length === 0) {
    return (
      <EmptyState
        title="Nenhum atraso"
        description="Quando uma mensalidade vencer sem pagamento, ela aparece aqui."
        data-testid="overdue-list-empty"
      />
    )
  }

  return (
    <div className="flex flex-col gap-tight" data-testid="overdue-list">
      {error !== undefined && <Alert data-testid="overdue-error">{error}</Alert>}

      <ul className="flex flex-col gap-tight">
        {overdue.map((entry) => (
          <Card as="li" key={entry.enrollmentId} data-testid={`overdue-row-${entry.enrollmentId}`}>
            <div className="flex items-center gap-snug">
              <Avatar name={entry.studentName} data-testid={`overdue-avatar-${entry.enrollmentId}`} />
              <div className="flex flex-col gap-0.5">
                <Link
                  href={`/students/${entry.studentId}`}
                  className="text-body font-medium text-on-surface underline"
                >
                  {entry.studentName}
                </Link>
                <span className="text-sm text-on-surface-muted">{entry.className}</span>
              </div>
            </div>

            <div className="flex flex-col gap-tight">
              {entry.pending.map((month) => {
                const referenceMonth = month.month.toISOString().slice(0, 7)
                return (
                  <div
                    key={referenceMonth}
                    className="flex items-center justify-between gap-snug text-sm"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="text-on-surface-muted">
                        {capitalize(MONTH_FORMATTER.format(month.month))}
                      </span>
                      <span className="font-medium text-warning">
                        Faltam{' '}
                        <Money
                          cents={month.remaining}
                          tone="pending"
                          data-testid={`overdue-remaining-${entry.enrollmentId}-${referenceMonth}`}
                        />
                      </span>
                    </div>

                    <Button
                      type="button"
                      variant="accent"
                      disabled={isPending}
                      onClick={() => requestLink(entry.enrollmentId, referenceMonth)}
                      data-testid={`overdue-notify-${entry.enrollmentId}-${referenceMonth}`}
                    >
                      {isPending ? 'Preparando…' : 'Avisar'}
                    </Button>
                  </div>
                )
              })}
            </div>
          </Card>
        ))}
      </ul>

      <BillingReminderModal preview={preview} onClose={closePreview} testIdBase="overdue-preview" />
    </div>
  )
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
