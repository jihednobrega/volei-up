'use client'

import { MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { LinkButton } from '@/components/ui/LinkButton'
import { Modal } from '@/components/ui/Modal'
import type { BillingPreview } from './useBillingReminder'

/**
 * A mensagem é exibida antes de abrir o WhatsApp.
 *
 * Ela vai para a família em nome da escola: o dono precisa poder ler o que
 * vai enviar, ainda mais na primeira vez, quando o texto padrão nunca foi
 * conferido por ele.
 */

interface BillingReminderModalProps {
  readonly preview: BillingPreview | null
  readonly onClose: () => void
  /** Prefixo dos testids desta instância — cada lista que usa o modal precisa do próprio. */
  readonly testIdBase: string
}

export function BillingReminderModal({ preview, onClose, testIdBase }: BillingReminderModalProps) {
  return (
    <Modal
      open={preview !== null}
      title="Enviar aviso"
      onClose={onClose}
      data-testid={`${testIdBase}-modal`}
    >
      {preview !== null && (
        <div className="flex flex-col gap-base">
          <p className="text-sm text-on-surface-muted">
            Para {preview.recipientKind === 'GUARDIAN' ? 'o responsável' : 'o aluno'}:{' '}
            <strong className="text-on-surface">{preview.recipientName}</strong>
          </p>

          <p
            className="whitespace-pre-wrap rounded-lg bg-surface-muted px-3 py-2 text-on-surface"
            data-testid={`${testIdBase}-message`}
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
              onClick={onClose}
              data-testid={`${testIdBase}-cancel`}
            >
              Cancelar
            </Button>

            {/*
              Abre o WhatsApp do dono. O envio é dele — o sistema não fala
              com ninguém sozinho, e por isso o rótulo é "Abrir", não
              "Enviar".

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
              data-testid={`${testIdBase}-open`}
            >
              <MessageCircle size={18} aria-hidden="true" />
              Abrir WhatsApp
            </LinkButton>
          </div>
        </div>
      )}
    </Modal>
  )
}
