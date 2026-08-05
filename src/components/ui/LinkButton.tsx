import Link from 'next/link'
import type { ReactNode } from 'react'

import { BUTTON_BASE, VARIANT_CLASSES, type ButtonVariant } from './button-variants'

/**
 * Link com aparência de botão.
 *
 * ⚠️ Existe para acabar com a reimplementação à mão, não por preferência.
 *
 * Havia seis lugares escrevendo o estilo de botão dentro de `<a>` ou `<Link>`,
 * incluindo o CTA principal do dono. O caso mais claro era "Abrir WhatsApp",
 * um `<a>` estilizado à mão **ao lado** de um `<Button>` de verdade: dois
 * componentes diferentes, no mesmo par de ações, com hover divergente.
 *
 * ⚠️ Navegação é `<a>`, ação é `<button>`. A regra não é estética.
 *
 * Um link abre em nova aba com o meio do mouse, é copiável, e o leitor de tela
 * o anuncia como link. Um botão dispara ação. Usar um pelo outro quebra
 * expectativa de teclado e de tecnologia assistiva — por isso este componente
 * dá a aparência sem trocar a semântica.
 */

interface LinkButtonProps {
  readonly href: string
  readonly variant?: ButtonVariant
  readonly fullWidth?: boolean
  readonly external?: boolean
  readonly children: ReactNode
  readonly className?: string
  readonly 'data-testid': string
}

export function LinkButton({
  href,
  variant = 'primary',
  fullWidth = false,
  external = false,
  children,
  className = '',
  'data-testid': testId,
}: LinkButtonProps) {
  const classes = [
    BUTTON_BASE,
    VARIANT_CLASSES[variant],
    fullWidth ? 'w-full' : '',
    className,
  ].join(' ')

  /*
   * Destino externo — WhatsApp, por exemplo — sai por `<a>` puro: o prefetch
   * e o roteamento do Next não valem para fora da aplicação. `noreferrer`
   * junto de `_blank` fecha o acesso a `window.opener`.
   */
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
        data-testid={testId}
      >
        {children}
      </a>
    )
  }

  return (
    <Link href={href} className={classes} data-testid={testId}>
      {children}
    </Link>
  )
}
