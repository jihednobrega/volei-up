import type { ReactNode } from 'react'

/**
 * Nota contextual — explicação junto do controle a que se refere.
 *
 * Substitui sete reimplementações do mesmo bloco cinza-azulado. O problema não
 * era a duplicação: era que **todas as sete eram iguais**, independentemente
 * do que diziam. "O histórico é preservado" e "esta ação encerra a matrícula"
 * tinham exatamente o mesmo peso visual.
 *
 * Diferente do `Alert`, o Callout não é anunciado por leitor de tela como
 * mudança de estado — é texto de apoio permanente, lido na ordem natural do
 * documento.
 */

type Tone = 'neutral' | 'info' | 'warning'

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-surface-muted text-on-surface-muted',
  info: 'bg-info-surface text-on-surface',
  warning: 'bg-warning-surface text-warning',
}

interface CalloutProps {
  readonly tone?: Tone
  readonly children: ReactNode
  readonly className?: string
  readonly 'data-testid': string
}

export function Callout({
  tone = 'neutral',
  children,
  className = '',
  'data-testid': testId,
}: CalloutProps) {
  return (
    <div
      data-testid={testId}
      className={['rounded-control px-3 py-2 text-sm', TONE_CLASSES[tone], className].join(' ')}
    >
      {children}
    </div>
  )
}
