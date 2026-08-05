'use client'

import { useId, useState } from 'react'

import { formatBRL, parseCents } from '@/lib/domain/money'

/**
 * =============================================================================
 * CAMPO DE VALOR MONETÁRIO — INV-04, RN-86, RN-91
 * =============================================================================
 *
 * Três comportamentos, cada um respondendo a um problema concreto.
 *
 * 1. **Sugere sem impor.** O valor da tabela da turma vem preenchido, mas o
 *    dono pode trocar. Ele negocia com as famílias: irmão, bolsa, acerto
 *    antigo. Um campo travado no valor de tabela obrigaria a mentir no
 *    cadastro para registrar a realidade.
 *
 * 2. **Reflete o que entendeu.** Abaixo do campo aparece o valor já
 *    interpretado — "R$ 180,00". Se o dono digitar "18000" pensando em cento e
 *    oitenta, ele vê "R$ 18.000,00" antes de salvar, não no relatório do fim
 *    do mês.
 *
 * 3. **Avisa da vigência.** Quando `effectiveNoticeMonth` é informado, o campo
 *    diz que o novo valor passa a valer no primeiro dia daquele mês. É a
 *    frase que o dono repete para o responsável: *"muda no mês que vem"*.
 *
 * ⚠️ O campo **nunca** converte entrada irreconhecível em zero. `parseCents`
 * devolve `null`, e a pré-visualização diz que o valor não foi entendido. Um
 * erro de digitação virando R$ 0,00 seria uma isenção silenciosa (RN-39).
 * =============================================================================
 */

/**
 * Monta o texto editável a partir dos centavos: `18000` → `"180,00"`.
 *
 * ⚠️ Aritmética **inteira**, sem `toFixed` — que o ESLint bloqueia no projeto
 * justamente por ser a porta de entrada do ponto flutuante em valor
 * monetário. Isto não é conversão para decimal: é a montagem de um texto de
 * campo, e o valor volta a ser centavos em `parseCents` antes de sair daqui.
 */
function centsToInput(value: number | undefined): string {
  if (value === undefined) return ''
  const whole = Math.trunc(value / 100)
  const fraction = String(Math.abs(value % 100)).padStart(2, '0')
  return `${whole},${fraction}`
}

interface AmountFieldProps {
  readonly name: string
  readonly label: string
  /** Valor inicial em centavos. */
  readonly defaultValue?: number | undefined
  /** Origem da sugestão, exibida ao usuário. Ex.: "tabela da turma". */
  readonly suggestionSource?: string | undefined
  /**
   * Mês em que o novo valor passa a valer, já formatado ("abril").
   * Presente apenas na alteração de valor, nunca na criação.
   */
  readonly effectiveNoticeMonth?: string | undefined
  readonly disabled?: boolean | undefined
  readonly required?: boolean | undefined
  readonly 'data-testid': string
}

export function AmountField({
  name,
  label,
  defaultValue,
  suggestionSource,
  effectiveNoticeMonth,
  disabled = false,
  required = false,
  'data-testid': testId,
}: AmountFieldProps) {
  const id = useId()

  const [text, setText] = useState(centsToInput(defaultValue))

  const cents = text.trim() === '' ? null : parseCents(text)
  const isUnrecognized = text.trim() !== '' && cents === null

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-on-surface">
        {label}
      </label>

      <div className="flex items-center gap-2">
        <span aria-hidden="true" className="text-base text-on-surface-muted">
          R$
        </span>

        <input
          id={id}
          name={name}
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={disabled}
          required={required}
          /*
            `inputMode="decimal"` abre o teclado numérico no celular, com
            vírgula. `type="text"` em vez de `type="number"`: o campo numérico
            do navegador rejeita a vírgula em alguns aparelhos e some com o
            que foi digitado — justamente o separador decimal brasileiro.
          */
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          aria-describedby={`${id}-preview`}
          aria-invalid={isUnrecognized}
          className={[
            'min-h-touch w-full rounded-lg border bg-surface px-3 text-base text-on-surface',
            'placeholder:text-placeholder',
            isUnrecognized ? 'border-danger' : 'border-border-strong',
          ].join(' ')}
          data-testid={`${testId}-input`}
        />
      </div>

      {/* Pré-visualização do que o sistema entendeu. */}
      <p
        id={`${id}-preview`}
        aria-live="polite"
        className={[
          'text-sm',
          isUnrecognized ? 'font-medium text-danger' : 'text-on-surface-muted',
        ].join(' ')}
        data-testid={`${testId}-preview`}
      >
        {text.trim() === ''
          ? 'Informe o valor da mensalidade.'
          : isUnrecognized
            ? 'Não entendi este valor. Use apenas números, como 180,00.'
            : `Valor: ${formatBRL(cents as number)}`}
      </p>

      {suggestionSource !== undefined && (
        <p className="text-sm text-on-surface-muted" data-testid={`${testId}-suggestion`}>
          Sugerido pela {suggestionSource}. Pode ser alterado.
        </p>
      )}

      {/*
        RN-86 e RN-91: o valor alterado não vale hoje. Dizer isso na hora da
        edição evita a cobrança errada no mês corrente — e evita a conversa
        difícil com o responsável depois.
      */}
      {effectiveNoticeMonth !== undefined && (
        <p
          className="rounded-lg bg-surface-muted px-3 py-2 text-sm text-on-surface"
          data-testid={`${testId}-effective-notice`}
        >
          O novo valor passa a valer em 1º de {effectiveNoticeMonth}. O mês atual continua com o
          valor vigente.
        </p>
      )}
    </div>
  )
}
