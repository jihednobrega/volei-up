/**
 * =============================================================================
 * AVATAR — iniciais
 * =============================================================================
 *
 * Um único par de cor, não uma paleta rotativa por pessoa. O mockup de
 * referência (Claude Design) usa quatro pares diferentes girando por índice
 * da lista — decorativo, sem significado. Neste sistema cor comunica ESTADO
 * (ver `globals.css`: sucesso, aviso, perigo, pendência), e reservar tons
 * "só para variar" entraria em conflito direto com essa regra na primeira
 * tela em que um aluno inadimplente calhasse de receber a cor de "sucesso".
 * Por isso: sempre `surface-muted` / `on-surface-muted`, em toda instância.
 */

type AvatarSize = 'sm' | 'md'

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'size-9 text-label',
  md: 'size-10 text-label',
}

interface AvatarProps {
  readonly name: string
  readonly size?: AvatarSize
  readonly className?: string
  readonly 'data-testid'?: string
}

export function Avatar({ name, size = 'md', className = '', ...rest }: AvatarProps) {
  return (
    <span
      {...rest}
      aria-hidden="true"
      className={[
        'inline-flex shrink-0 items-center justify-center rounded-full bg-surface-muted font-bold text-on-surface-muted',
        SIZE_CLASSES[size],
        className,
      ].join(' ')}
    >
      {initialsOf(name)}
    </span>
  )
}

/** "Marina Alves" → "MA". Nome sem sobrenome usa só a primeira letra. */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ''
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : ''
  return (first + second).toUpperCase()
}
