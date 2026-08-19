'use client'

import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Alert'
import { Avatar } from '@/components/ui/Avatar'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Money } from '@/components/ui/Money'
import { StateIcon } from '@/components/ui/StatusIcon'
import { BillingReminderModal } from './BillingReminderModal'
import { useBillingReminder } from './useBillingReminder'
import type { DueToday } from '@/lib/actions/reports'

/**
 * =============================================================================
 * VENCIMENTOS DE HOJE — US-16
 * =============================================================================
 *
 * A primeira coisa da tela inicial do dono, e a única que **muda todo dia e
 * exige ação hoje** (Q8=A).
 *
 * ⚠️ Três estados de linha, e nenhum deles é "isento":
 *
 *   em aberto, com contato   -> botão "Avisar"
 *   em aberto, sem contato   -> botão "Cadastrar telefone", leva à ficha
 *   quitado                  -> marcado, sem botão
 *
 * O isento **não chega até aqui** (RN-147). A ausência acontece na consulta,
 * não na renderização — cobrar um aluno bolsista é constrangedor para as duas
 * partes, e o erro seria do sistema.
 * =============================================================================
 */

interface DueTodayListProps {
  readonly dues: readonly DueToday[]
  readonly referenceMonth: string
}

export function DueTodayList({ dues, referenceMonth }: DueTodayListProps) {
  const router = useRouter()
  const { preview, error, isPending, requestLink, closePreview } = useBillingReminder()

  if (dues.length === 0) {
    return (
      <EmptyState
        title="Nenhum vencimento hoje"
        description="Quando houver mensalidades vencendo, elas aparecem aqui."
        data-testid="due-today-empty"
      />
    )
  }

  return (
    <div className="flex flex-col gap-tight" data-testid="due-today-list">
      {error !== undefined && (
        <Alert data-testid="due-today-error">{error}</Alert>
      )}

      <ul className="flex flex-col gap-tight">
        {dues.map((due) => (
          <Card
            as="li"
            key={due.enrollmentId}
            data-testid={`due-today-row-${due.enrollmentId}`}
          >
            <div className="flex items-start justify-between gap-snug">
              <div className="flex items-center gap-snug">
                <Avatar name={due.studentName} data-testid={`due-today-avatar-${due.enrollmentId}`} />
                <div className="flex flex-col gap-0.5">
                  <span className="text-body font-medium text-on-surface">{due.studentName}</span>
                  <span className="text-sm text-on-surface-muted">{due.className}</span>
                </div>
              </div>

              <div className="flex flex-col items-end gap-0.5">
                <Money cents={due.amount} size="figure" data-testid={`due-today-amount-${due.enrollmentId}`} />

                {due.settled && (
                  <span
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-success"
                    data-testid={`due-today-settled-${due.enrollmentId}`}
                  >
                    <StateIcon state="settled" />
                    Pago
                  </span>
                )}
              </div>
            </div>

            {/*
              A linha quitada permanece na lista, marcada e sem botão (RN-143).
              Removê-la faria o dono se perguntar se esqueceu alguém — e
              conferir na mão, que é o trabalho que o sistema veio eliminar.
            */}
            {!due.settled &&
              (due.hasContact ? (
                <Button
                  type="button"
                  variant="accent"
                  disabled={isPending}
                  onClick={() => requestLink(due.enrollmentId, referenceMonth)}
                  data-testid={`due-today-notify-${due.enrollmentId}`}
                >
                  {isPending ? 'Preparando…' : 'Avisar'}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => router.push(`/students/${due.studentId}`)}
                  data-testid={`due-today-no-contact-${due.enrollmentId}`}
                >
                  Sem telefone — cadastrar
                </Button>
              ))}
          </Card>
        ))}
      </ul>

      <BillingReminderModal preview={preview} onClose={closePreview} testIdBase="due-today-preview" />
    </div>
  )
}
