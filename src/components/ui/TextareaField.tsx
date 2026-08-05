import type { TextareaHTMLAttributes } from 'react'
import { useId } from 'react'

/**
 * Campo de texto longo — mensagem de cobrança.
 *
 * ⚠️ Era o único campo do sistema sem `min-h-touch`.
 *
 * Escrito à mão em `BillingMessageForm`, ficou de fora da regra global de
 * altura mínima e também do tratamento de erro acessível. A altura não é o
 * problema aqui — um textarea já é alto —, mas a ausência de
 * `aria-invalid`/`aria-describedby` é a mesma dos selects.
 *
 * API espelhando `Field`, pelo mesmo motivo.
 */

interface TextareaFieldProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  readonly label: string
  readonly error?: string | undefined
  readonly hint?: string | undefined
  readonly 'data-testid': string
}

export function TextareaField({
  label,
  error,
  hint,
  className = '',
  rows = 5,
  ...rest
}: TextareaFieldProps) {
  const id = useId()
  const errorId = `${id}-error`
  const hintId = `${id}-hint`

  const describedBy =
    [error !== undefined ? errorId : null, hint !== undefined ? hintId : null]
      .filter(Boolean)
      .join(' ') || undefined

  return (
    <div className="flex flex-col gap-tight">
      <label htmlFor={id} className="text-sm font-medium text-on-surface">
        {label}
      </label>

      <textarea
        {...rest}
        id={id}
        rows={rows}
        aria-invalid={error !== undefined}
        aria-describedby={describedBy}
        className={[
          'w-full rounded-control border bg-surface px-3 py-2 text-base text-on-surface',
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
