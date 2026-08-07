'use client'

import { useState, useTransition } from 'react'

import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Alert'
import { PageHeader } from '@/components/ui/PageHeader'
import { TextareaField } from '@/components/ui/TextareaField'
import { ActionForm } from '@/components/ui/ActionForm'
import { defaultBillingTemplateAction, saveBillingTemplateAction } from '@/lib/actions/billing'
import { renderTemplate } from '@/lib/domain/billing'

/**
 * =============================================================================
 * TEXTO DA COBRANÇA — US-16, Q1=C
 * =============================================================================
 *
 * ⚠️ Esta tela existe porque **o tom de uma cobrança é do dono, não do
 * sistema**. Ele conhece as famílias e sabe o que soa natural na escola dele.
 *
 * A pré-visualização é o que substitui a validação de marcadores: em vez de
 * recusar `{Aluno}` escrito errado, a tela **mostra** o resultado, e ele
 * corrige sozinho ao ver o marcador literal na frase (RN-154).
 * =============================================================================
 */

const MARKERS = ['{aluno}', '{valor}', '{vencimento}', '{turma}', '{mes}'] as const

/** Dados de exemplo para a pré-visualização. Nome e valor fictícios. */
const SAMPLE = {
  aluno: 'Joãozinho',
  valor: 15000,
  vencimento: new Date(Date.UTC(2026, 2, 10, 12)),
  turma: 'Intermediária',
  mes: 'março',
}

interface BillingMessageFormProps {
  readonly initialBody: string
}

export function BillingMessageForm({ initialBody }: BillingMessageFormProps) {
  const [body, setBody] = useState(initialBody)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | undefined>(undefined)
  const [isPending, startTransition] = useTransition()

  function submit(formData: FormData) {
    setError(undefined)
    setSaved(false)

    startTransition(async () => {
      const result = await saveBillingTemplateAction(formData)

      if (!result.ok) {
        setError(result.error)
        return
      }

      setSaved(true)
    })
  }

  /**
   * "Restaurar padrão" **não grava** — devolve o texto para o campo.
   *
   * O dono ainda precisa salvar, e assim vê o que vai gravar antes de gravar.
   * Existe porque quem apaga tudo e não sabe o que escrever fica travado.
   */
  function restore() {
    setSaved(false)
    startTransition(async () => {
      const result = await defaultBillingTemplateAction()
      if (result.ok) setBody(result.data)
    })
  }

  return (
    <div className="flex flex-col gap-loose" data-testid="billing-message-form">
      <PageHeader
        title="Mensagem de cobrança"
        back={{ href: '/', label: 'Voltar' }}
        meta={
          <p className="text-sm text-on-surface-muted">
            É o texto que abre no WhatsApp quando você toca em “Avisar”. Ele vai para a família em
            nome da escola.
          </p>
        }
      />

      <ActionForm action={submit} className="flex flex-col gap-base" noValidate>
        <TextareaField
          label="Mensagem"
          name="body"
          value={body}
          onChange={(event) => {
            setBody(event.target.value)
            setSaved(false)
          }}
          rows={5}
          disabled={isPending}
          data-testid="billing-message-input"
        />

        <div className="flex flex-col gap-hair">
          <p className="text-sm font-medium text-on-surface">Marcadores</p>
          <p className="text-sm text-on-surface-muted" data-testid="billing-message-markers">
            {MARKERS.join(' · ')}
          </p>
        </div>

        {/*
          Atualizada a cada tecla. É assim que o dono percebe um marcador
          escrito errado — sem o sistema precisar recusar o texto.
        */}
        <div className="flex flex-col gap-hair">
          <p className="text-sm font-medium text-on-surface">Como vai ficar</p>
          <p
            className="whitespace-pre-wrap rounded-lg bg-surface-muted px-3 py-2 text-on-surface"
            data-testid="billing-message-preview"
          >
            {renderTemplate(body, SAMPLE)}
          </p>
        </div>

        {error !== undefined && (
          <Alert data-testid="billing-message-error">{error}</Alert>
        )}

        {saved && (
          <p role="status" className="text-sm font-medium text-success" data-testid="billing-message-saved">
            Mensagem salva.
          </p>
        )}

        <div className="flex gap-tight">
          <Button
            type="button"
            variant="ghost"
            fullWidth
            disabled={isPending}
            onClick={restore}
            data-testid="billing-message-restore"
          >
            Restaurar padrão
          </Button>
          <Button
            type="submit"
            variant="accent"
            fullWidth
            disabled={isPending}
            data-testid="billing-message-submit"
          >
            {isPending ? 'Salvando…' : 'Salvar'}
          </Button>
        </div>
      </ActionForm>
    </div>
  )
}

