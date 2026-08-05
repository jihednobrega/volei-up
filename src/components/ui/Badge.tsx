import type { ReactNode } from 'react'

/**
 * Etiqueta de estado — "inativo", "encerrada".
 *
 * ⚠️ 13px, não 12px.
 *
 * As seis reimplementações que este componente substitui usavam `text-xs`, o
 * menor texto do sistema, para carregar a informação que mais muda o
 * significado de uma linha: que aquele registro não vale mais. Lido sob o sol
 * da quadra, em cinza claro, num tamanho que já era o menor da tela.
 *
 * O tom continua discreto de propósito — um aluno inativo não é um erro, é um
 * fato. Mas discreto e ilegível são coisas diferentes.
 */

type Tone = 'neutral' | 'success' | 'warning' | 'danger'

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-surface-muted text-on-surface-muted',
  success: 'bg-success-surface text-success',
  warning: 'bg-warning-surface text-warning',
  danger: 'bg-danger-surface text-danger',
}

interface BadgeProps {
  readonly tone?: Tone
  readonly children: ReactNode
  readonly className?: string
  readonly 'data-testid': string
}

export function Badge({
  tone = 'neutral',
  children,
  className = '',
  'data-testid': testId,
}: BadgeProps) {
  return (
    <span
      data-testid={testId}
      className={[
        'inline-flex items-center rounded-control px-2 py-0.5 text-caption font-medium',
        TONE_CLASSES[tone],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  )
}
