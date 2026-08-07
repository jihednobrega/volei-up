import type { ReactNode } from 'react'

/**
 * =============================================================================
 * CARD — superfície elevada
 * =============================================================================
 *
 * Substitui treze reimplementações do mesmo bloco, que divergiam em raio:
 * umas com `rounded-xl`, outras com `rounded-lg`, no mesmo papel.
 *
 * ⚠️ O `bg-surface` é obrigatório, não decorativo.
 *
 * A maioria daquelas reimplementações não declarava fundo — herdava o branco
 * do `body`. Quando o fundo do app passou a ser recuado, elas ficaram sem
 * destaque nenhum: card recuado sobre fundo recuado. O card precisa carregar
 * a própria superfície para existir como plano.
 *
 * `density="compact"` serve às linhas de lista no desktop; `comfortable` é o
 * padrão do celular e dos painéis.
 */

type Density = 'comfortable' | 'compact'

const DENSITY_CLASSES: Record<Density, string> = {
  comfortable: 'p-4',
  compact: 'px-4 py-3',
}

interface CardProps {
  readonly as?: 'div' | 'li' | 'section'
  readonly density?: Density
  /** Linha de lista com ações reveladas no desktop. */
  readonly row?: boolean
  readonly children: ReactNode
  readonly className?: string
  readonly 'aria-labelledby'?: string
  readonly 'data-testid': string
}

export function Card({
  as: Tag = 'div',
  density = 'comfortable',
  row = false,
  children,
  className = '',
  'data-testid': testId,
  ...rest
}: CardProps) {
  return (
    <Tag
      {...rest}
      data-testid={testId}
      className={[
        'flex flex-col gap-snug rounded-card border border-border bg-surface shadow-raised',
        DENSITY_CLASSES[density],
        /* Linha densa a partir de md; abaixo disso o cartão empilhado
           permanece exatamente como está no celular. */
        row ? 'md:flex-row md:items-center md:justify-between md:gap-base md:py-2' : '',
        className,
      ].join(' ')}
    >
      {children}
    </Tag>
  )
}
