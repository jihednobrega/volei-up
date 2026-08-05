import type { InputHTMLAttributes } from 'react'
import { useId } from 'react'

/**
 * Campo de busca — alunos e lançamento de pagamento.
 *
 * `type="search"` com `autoComplete="off"` por padrão: sugestão do navegador
 * numa busca de nomes atrapalha mais do que ajuda, porque oferece termos de
 * outros formulários.
 *
 * ⚠️ O rótulo é visível, não `sr-only`.
 *
 * A tentação em busca é usar só o placeholder. Não aqui: o placeholder é
 * instrução ("Comece a digitar") e some ao digitar, justamente quando a pessoa
 * pode precisar confirmar o que aquele campo faz. O produto é lido sob sol na
 * quadra — texto que some não é rótulo.
 */

interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> {
  readonly label: string
  readonly hint?: string | undefined
  readonly 'data-testid': string
}

export function SearchField({
  label,
  hint,
  className = '',
  autoComplete = 'off',
  ...rest
}: SearchFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`

  return (
    <div className="flex flex-col gap-tight">
      <label htmlFor={id} className="text-sm font-medium text-on-surface">
        {label}
      </label>

      <input
        {...rest}
        id={id}
        type="search"
        autoComplete={autoComplete}
        aria-describedby={hint !== undefined ? hintId : undefined}
        className={[
          'min-h-touch w-full rounded-control border border-border-strong bg-surface px-3',
          'text-base text-on-surface placeholder:text-placeholder',
          className,
        ].join(' ')}
      />

      {hint !== undefined && (
        <p id={hintId} className="text-sm text-on-surface-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
