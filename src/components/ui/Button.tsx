import type { ButtonHTMLAttributes, ReactNode } from 'react'

/**
 * Botão — NFR-47, NFR-48.
 *
 * ⚠️ A variante `accent` usa **texto marinho sobre coral**, nunca branco.
 *
 *   coral sobre marinho .... 5,5:1  ✅ AA
 *   branco sobre coral ..... 2,8:1  ❌ reprova
 *
 * O par de cores está fixado aqui justamente para que o erro não dependa de
 * alguém lembrar do cálculo. Ver `globals.css`.
 */

type Variant = 'primary' | 'accent' | 'ghost' | 'danger'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: Variant
  readonly fullWidth?: boolean
  readonly children: ReactNode
  /** Obrigatório: regra de código automatizável do AI-DLC. */
  readonly 'data-testid': string
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-brand-600',
  // Texto marinho sobre coral. Não trocar por branco.
  accent: 'bg-accent text-on-accent hover:bg-accent-300',
  ghost: 'bg-transparent text-brand-700 hover:bg-brand-50 border border-border-strong',
  danger: 'bg-danger text-on-danger hover:opacity-90',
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
        // min-h-touch garante o alvo de 44px do NFR-47.
        'min-h-touch inline-flex items-center justify-center gap-2 rounded-lg px-5',
        'font-medium transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT_CLASSES[variant],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}
