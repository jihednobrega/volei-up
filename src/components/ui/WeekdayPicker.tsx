'use client'

import { useState } from 'react'
import type { Weekday } from '@prisma/client'

import { WEEKDAY_ORDER, WEEKDAY_SHORT, sortWeekdays } from '@/lib/weekday-labels'

/**
 * =============================================================================
 * SELEÇÃO DE DIAS — INV-01, RN-73
 * =============================================================================
 *
 * ⚠️ **A propriedade `available` restringe o que existe na tela, não o que é
 * aceito depois.**
 *
 * Quando este seletor é usado numa matrícula, ele recebe os dias da turma. Os
 * demais dias **não são renderizados** — não aparecem desabilitados, não
 * aparecem em cinza, simplesmente não estão lá.
 *
 * A diferença importa. Um dia desabilitado ainda comunica "existe, mas você
 * não pode" — e convida o dono a procurar como habilitar. Um dia ausente não
 * levanta pergunta nenhuma: a turma da terça e quinta oferece terça e quinta.
 *
 * O erro que isso elimina: matricular o aluno num dia em que a turma não
 * funciona. Ele nunca apareceria em lista de chamada alguma, e ninguém
 * entenderia o motivo.
 *
 * A ação verifica a mesma regra de novo (`daysBelongToClass`), porque a
 * interface não é fronteira de confiança. Aqui a regra evita o engano; lá ela
 * evita o ataque.
 * =============================================================================
 */

interface WeekdayPickerProps {
  readonly name: string
  readonly legend: string
  /**
   * Dias oferecidos. Ausente significa "a semana inteira" — o caso do
   * cadastro de turma, onde o dono define quais dias passam a existir.
   */
  readonly available?: readonly Weekday[] | undefined
  readonly defaultValue?: readonly Weekday[] | undefined
  readonly disabled?: boolean | undefined
  readonly hint?: string | undefined
  readonly onChange?: ((days: readonly Weekday[]) => void) | undefined
  readonly 'data-testid': string
}

export function WeekdayPicker({
  name,
  legend,
  available,
  defaultValue = [],
  disabled = false,
  hint,
  onChange,
  'data-testid': testId,
}: WeekdayPickerProps) {
  const options = sortWeekdays(available === undefined ? WEEKDAY_ORDER : available)
  const [selected, setSelected] = useState<readonly Weekday[]>(sortWeekdays(defaultValue))

  function toggle(day: Weekday) {
    const next = selected.includes(day)
      ? selected.filter((current) => current !== day)
      : sortWeekdays([...selected, day])

    setSelected(next)
    onChange?.(next)
  }

  return (
    <fieldset className="flex flex-col gap-tight" data-testid={testId}>
      <legend className="text-sm font-medium text-on-surface">{legend}</legend>

      {/*
        Botões grandes lado a lado, não uma lista de caixas de seleção.
        O dono toca isto com o polegar, segurando o celular com uma mão — o
        alvo de 44px do NFR-47 é o mínimo, e aqui usamos mais.
      */}
      <div className="flex flex-wrap gap-tight">
        {options.map((day) => {
          const isSelected = selected.includes(day)

          return (
            <label
              key={day}
              className={[
                'flex min-h-touch min-w-[3.25rem] cursor-pointer items-center justify-center',
                'rounded-control border px-3 text-base font-medium transition-colors',
                /* ⚠️ SC 2.4.7 (nível A) — o input real é `sr-only`, então o
                   `:focus-visible` global aplicava o contorno num elemento de
                   1px invisível. Quem navega por teclado não via onde estava.
                   `has-[:focus-visible]` traz o anel para o rótulo de 44px,
                   que é o que a pessoa realmente enxerga. */
                'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent-500',
                'has-[:focus-visible]:outline-offset-2',
                isSelected
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-border-strong bg-surface text-on-surface hover:bg-surface-muted',
                disabled ? 'cursor-not-allowed opacity-50' : '',
              ].join(' ')}
              data-testid={`${testId}-option-${day}`}
            >
              <input
                type="checkbox"
                name={name}
                value={day}
                checked={isSelected}
                disabled={disabled}
                onChange={() => toggle(day)}
                /* Fora da vista, dentro do fluxo de foco: o teclado e o
                   leitor de tela continuam alcançando o controle real. */
                className="sr-only"
                data-testid={`${testId}-input-${day}`}
              />
              {WEEKDAY_SHORT[day]}
            </label>
          )
        })}
      </div>

      {hint !== undefined && <p className="text-sm text-on-surface-muted">{hint}</p>}

      <p className="sr-only" aria-live="polite">
        {selected.length === 0
          ? 'Nenhum dia selecionado'
          : `${selected.length} ${selected.length === 1 ? 'dia selecionado' : 'dias selecionados'}`}
      </p>
    </fieldset>
  )
}
