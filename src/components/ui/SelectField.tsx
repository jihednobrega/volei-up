import type { SelectHTMLAttributes, ReactNode } from 'react'
import { useId } from 'react'

/**
 * =============================================================================
 * CAMPO DE SELEÇÃO
 * =============================================================================
 *
 * ⚠️ Este componente não é conveniência: é correção de acessibilidade.
 *
 * Havia cinco selects escritos à mão — turma, matrícula, categoria de despesa,
 * mês de referência e método de pagamento — repetindo literalmente a mesma
 * string de classes. Nenhum deles tinha `aria-invalid` nem
 * `aria-describedby`, recursos que o `Field` já implementava desde a U1.
 *
 * O efeito prático: quando a validação do servidor recusava a categoria de uma
 * despesa, o erro aparecia como parágrafo solto no fim do formulário, sem
 * vínculo nenhum com o campo. Quem usa leitor de tela ouvia "não foi possível
 * concluir" e tinha de varrer o formulário inteiro para descobrir onde.
 *
 * A API espelha `Field` de propósito — mesmo `label`, `error`, `hint`, mesmo
 * `useId`, mesmo `data-testid` obrigatório. Quem já sabe usar um sabe usar o
 * outro, e a divergência deixa de ser possível.
 * =============================================================================
 */

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  readonly label: string
  readonly error?: string | undefined
  readonly hint?: string | undefined
  readonly children: ReactNode
  readonly 'data-testid': string
}

export function SelectField({
  label,
  error,
  hint,
  children,
  className = '',
  ...rest
}: SelectFieldProps) {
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

      <select
        {...rest}
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={describedBy}
        className={[
          'min-h-touch w-full rounded-control border bg-surface px-3 text-base text-on-surface',
          error !== undefined ? 'border-danger' : 'border-border-strong',
          className,
        ].join(' ')}
      >
        {children}
      </select>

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
