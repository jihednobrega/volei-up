import type { ButtonHTMLAttributes, ReactNode } from 'react'

import {
  BUTTON_BASE,
  BUTTON_DISABLED,
  VARIANT_CLASSES,
  type ButtonVariant,
} from './button-variants'

/**
 * Botão — NFR-47, NFR-48.
 *
 * As variantes e o cálculo de contraste que as sustenta vivem em
 * `button-variants.ts`, compartilhados com `LinkButton` para que um botão e um
 * link com cara de botão nunca divirjam.
 */

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant
  readonly fullWidth?: boolean
  readonly children: ReactNode
  /** Obrigatório: regra de código automatizável do AI-DLC. */
  readonly 'data-testid': string
}

export function Button({
  variant = 'primary',
  fullWidth = false,
  disabled,
  children,
  className = '',
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled}
      className={[
        BUTTON_BASE,
        VARIANT_CLASSES[variant],
        BUTTON_DISABLED,
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}
