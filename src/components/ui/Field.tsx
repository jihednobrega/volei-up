import type { InputHTMLAttributes } from 'react'
import { useId } from 'react'

/**
 * Campo de formulário — NFR-47, NFR-48, NFR-49.
 *
 * Requisitos aplicados:
 *   • rótulo **visível**, não apenas texto de exemplo (RNF-05)
 *   • erro associado programaticamente ao campo, para leitor de tela
 *   • alvo de toque de 44px
 *   • mensagens em português
 *
 * O rótulo visível importa mais do que parece neste projeto: o dono opera em
 * pé, na quadra, com o sol na tela. Texto de exemplo dentro do campo some ao
 * digitar e some no contraste.
 */

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  readonly label: string
  readonly error?: string | undefined
  readonly hint?: string | undefined
  readonly 'data-testid': string
}

export function Field({ label, error, hint, className = '', ...rest }: FieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const hintId = `${id}-hint`

  const describedBy =
    [error !== undefined ? errorId : null, hint !== undefined ? hintId : null]
      .filter(Boolean)
      .join(' ') || undefined

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-on-surface">
        {label}
      </label>

      <input
        {...rest}
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={describedBy}
        className={[
          'min-h-touch w-full rounded-full border bg-surface px-5 text-base text-on-surface',
          'placeholder:text-placeholder',
          error !== undefined ? 'border-danger' : 'border-border-strong',
          className,
        ].join(' ')}
      />

      {hint !== undefined && (
        <p id={hintId} className="text-sm text-on-surface-muted">
          {hint}
        </p>
      )}

      {error !== undefined && (
        <p id={errorId} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
