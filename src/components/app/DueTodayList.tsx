'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { MessageCircle } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Alert'
import { Avatar } from '@/components/ui/Avatar'
import { Card } from '@/components/ui/Card'
import { LinkButton } from '@/components/ui/LinkButton'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { Money } from '@/components/ui/Money'
import { StateIcon } from '@/components/ui/StatusIcon'
import { billingLinkAction } from '@/lib/actions/billing'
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

interface Preview {
  readonly url: string
  readonly recipientName: string
  readonly recipientKind: 'GUARDIAN' | 'STUDENT'
  readonly message: string
}

export function DueTodayList({ dues, referenceMonth }: DueTodayListProps) {
  const router = useRouter()
  const [preview, setPreview] = useState<Preview | null>(null)
  const [error, setError] = useState<string | undefined>(undefined)
  const [isPending, startTransition] = useTransition()

  function requestLink(enrollmentId: string) {
    setError(undefined)

    startTransition(async () => {
      const formData = new FormData()
      formData.set('enrollmentId', enrollmentId)
      formData.set('referenceMonth', referenceMonth)

      const result = await billingLinkAction(formData)

      if (!result.ok) {
        setError(result.error)
        return
      }

      if ('kind' in result.data) {
        // Falta contato: leva à ficha em vez de travar (RN-152).
        router.push(`/students/${result.data.studentId}`)
        return
      }

      setPreview(result.data)
    })
  }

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
                  onClick={() => requestLink(due.enrollmentId)}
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

      {/*
        A mensagem é exibida antes de abrir o WhatsApp.

        Ela vai para a família em nome da escola: o dono precisa poder ler o que
        vai enviar, ainda mais na primeira vez, quando o texto padrão nunca foi
        conferido por ele.
      */}
      <Modal
        open={preview !== null}
        title="Enviar aviso"
        onClose={() => setPreview(null)}
        data-testid="due-today-preview-modal"
      >
        {preview !== null && (
          <div className="flex flex-col gap-base">
            <p className="text-sm text-on-surface-muted">
              Para {preview.recipientKind === 'GUARDIAN' ? 'o responsável' : 'o aluno'}:{' '}
              <strong className="text-on-surface">{preview.recipientName}</strong>
            </p>

            <p
              className="whitespace-pre-wrap rounded-lg bg-surface-muted px-3 py-2 text-on-surface"
              data-testid="due-today-preview-message"
            >
              {preview.message}
            </p>

            {/*
              ⚠️ Não é 50/50. "Abrir WhatsApp" é a ação de verdade desta
              tela — cresce (`flex-1`) e carrega o ícone; "Cancelar" só sai do
              caminho, do tamanho do próprio texto.
            */}
            <div className="flex gap-tight">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setPreview(null)}
                data-testid="due-today-preview-cancel"
              >
                Cancelar
              </Button>

              {/*
                Abre o WhatsApp do dono. O envio é dele — o sistema não fala
                com ninguém sozinho, e por isso o rótulo é "Abrir", não
                "Enviar".

                Continua sendo `<a>`, não botão: é navegação para fora da
                aplicação, e o `LinkButton` dá a aparência sem trocar a
                semântica. Antes era um `<a>` estilizado à mão ao lado de um
                `<Button>` de verdade — dois componentes diferentes no mesmo
                par de ações, com hover divergente entre si.

                ⚠️ `MessageCircle`, não o logo do WhatsApp: lucide-react não
                inclui ícones de marca, e reproduzir o glifo proprietário à
                mão traria um problema de licenciamento que um ícone
                genérico de mensagem não tem.
              */}
              <LinkButton
                href={preview.url}
                variant="accent"
                external
                fullWidth
                className="flex-1"
                data-testid="due-today-preview-open"
              >
                <MessageCircle size={18} aria-hidden="true" />
                Abrir WhatsApp
              </LinkButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
