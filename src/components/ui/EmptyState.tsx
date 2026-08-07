import type { ReactNode } from 'react'

/**
 * Estado vazio — decisão Q8=B do Functional Design.
 *
 * Construído uma vez na U1 e **permanece válido** nas unidades seguintes: na
 * U4, "nenhum vencimento hoje" continua sendo exibido quando de fato não
 * houver vencimentos, o que é critério de aceite da US-19.
 *
 * A mensagem diz o que está acontecendo em linguagem do negócio, não de
 * sistema — "nenhuma turma hoje", nunca "lista vazia" (NFR-50).
 */

interface EmptyStateProps {
  readonly title: string
  readonly description?: string | undefined
  readonly action?: ReactNode
  readonly 'data-testid': string
}

export function EmptyState({
  title,
  description,
  action,
  'data-testid': testId,
}: EmptyStateProps) {
  return (
    <div
      data-testid={testId}
      className="flex flex-col items-center gap-snug rounded-card border border-border bg-surface-muted px-4 py-8 text-center"
    >
      <p className="font-medium text-on-surface">{title}</p>

      {description !== undefined && (
        <p className="max-w-sm text-sm text-on-surface-muted">{description}</p>
      )}

      {action}
    </div>
  )
}
