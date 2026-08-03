import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fc from 'fast-check'

import { AmountField } from './AmountField'
import { formatBRL } from '@/lib/domain/money'
import { cents, invalidMoneyInput, validMoneyInput } from '@/lib/domain/generators'

/**
 * `Intl` separa "R$" do número com **espaço inseparável** (U+00A0).
 *
 * `toHaveTextContent` normaliza os espaços do elemento, mas não os da string
 * esperada — comparar direto com `formatBRL(...)` falharia sobre um componente
 * correto. As asserções com texto literal passam porque já usam espaço comum.
 *
 * O caractere entra como escape (` `), não como literal: espaço
 * inseparável é invisível no editor, e um apagado por engano quebraria o teste
 * sem deixar rastro na revisão.
 */
const NBSP = '\u00a0'
const asPlainText = (value: number) => formatBRL(value).split(NBSP).join(' ')

/**
 * =============================================================================
 * INV-04 — O CAMPO NUNCA INVENTA UM VALOR
 * =============================================================================
 *
 * A verificação que trava a decisão mais importante: **entrada
 * irreconhecível não vira zero**.
 *
 * Zero é um valor legítimo no sistema (isenção). Se o campo converter "abc"
 * ou "12,,5" em zero, o dono registra uma isenção sem perceber, e isso só
 * aparece no relatório do fim do mês — quando o total não bate e a confiança
 * no sistema já foi embora.
 * =============================================================================
 */

describe('AmountField', () => {
  it('mostra o valor que entendeu enquanto o dono digita', async () => {
    const user = userEvent.setup()
    render(<AmountField name="amount" label="Mensalidade" data-testid="amount" />)

    await user.type(screen.getByTestId('amount-input'), '180,00')

    expect(screen.getByTestId('amount-preview')).toHaveTextContent('R$ 180,00')
  })

  it('revela o engano de digitar 18000 pensando em 180', async () => {
    const user = userEvent.setup()
    render(<AmountField name="amount" label="Mensalidade" data-testid="amount" />)

    await user.type(screen.getByTestId('amount-input'), '18000')

    // Antes de salvar, não no relatório.
    expect(screen.getByTestId('amount-preview')).toHaveTextContent('R$ 18.000,00')
  })

  it('recusa entrada irreconhecível em vez de convertê-la para zero', async () => {
    const user = userEvent.setup()
    render(<AmountField name="amount" label="Mensalidade" data-testid="amount" />)

    await user.type(screen.getByTestId('amount-input'), 'abc')

    const preview = screen.getByTestId('amount-preview')
    expect(preview).toHaveTextContent('Não entendi este valor')
    expect(preview).not.toHaveTextContent('R$ 0,00')
    expect(screen.getByTestId('amount-input')).toHaveAttribute('aria-invalid', 'true')
  })

  it('instrui, em vez de recusar, quando o campo está vazio', () => {
    render(<AmountField name="amount" label="Mensalidade" data-testid="amount" />)

    const preview = screen.getByTestId('amount-preview')
    expect(preview).toHaveTextContent('Informe o valor')
    expect(screen.getByTestId('amount-input')).toHaveAttribute('aria-invalid', 'false')
  })

  it('preenche o campo com o valor recebido em centavos', () => {
    render(
      <AmountField name="amount" label="Mensalidade" defaultValue={18000} data-testid="amount" />,
    )

    expect(screen.getByTestId('amount-input')).toHaveValue('180,00')
  })

  it('preserva os centavos quebrados na ida e volta', () => {
    render(
      <AmountField name="amount" label="Mensalidade" defaultValue={18050} data-testid="amount" />,
    )

    expect(screen.getByTestId('amount-input')).toHaveValue('180,50')
    expect(screen.getByTestId('amount-preview')).toHaveTextContent('R$ 180,50')
  })

  it('diz que a sugestão pode ser alterada', () => {
    render(
      <AmountField
        name="amount"
        label="Mensalidade"
        defaultValue={18000}
        suggestionSource="tabela da turma"
        data-testid="amount"
      />,
    )

    expect(screen.getByTestId('amount-suggestion')).toHaveTextContent('Pode ser alterado')
  })

  /**
   * RN-86 e RN-91 — a frase que o dono repete ao responsável.
   *
   * Sem este aviso, ele altera o valor esperando cobrar hoje, e a cobrança do
   * mês corrente sai com o valor antigo. A conversa difícil com a família vem
   * depois.
   */
  it('avisa da vigência quando o mês é informado', () => {
    render(
      <AmountField
        name="amount"
        label="Novo valor"
        effectiveNoticeMonth="abril"
        data-testid="amount"
      />,
    )

    const notice = screen.getByTestId('amount-effective-notice')
    expect(notice).toHaveTextContent('1º de abril')
    expect(notice).toHaveTextContent('mês atual continua com o valor vigente')
  })

  it('não exibe aviso de vigência na criação', () => {
    render(<AmountField name="amount" label="Mensalidade" data-testid="amount" />)

    expect(screen.queryByTestId('amount-effective-notice')).toBeNull()
  })

  it('usa teclado decimal, não campo numérico do navegador', () => {
    render(<AmountField name="amount" label="Mensalidade" data-testid="amount" />)

    const input = screen.getByTestId('amount-input')
    // `type="number"` descarta a vírgula em alguns aparelhos — e a vírgula é
    // o separador decimal que o dono digita.
    expect(input).toHaveAttribute('type', 'text')
    expect(input).toHaveAttribute('inputMode', 'decimal')
  })

  /** PBT-03 — ida e volta: centavos → texto do campo → centavos. */
  it('propriedade: o valor exibido no campo devolve os mesmos centavos', () => {
    fc.assert(
      fc.property(cents(), (value) => {
        const { unmount } = render(
          <AmountField
            name="amount"
            label="Mensalidade"
            defaultValue={value}
            data-testid="amount"
          />,
        )

        try {
          expect(screen.getByTestId('amount-preview')).toHaveTextContent(asPlainText(value))
        } finally {
          unmount()
        }
      }),
      { numRuns: 50 },
    )
  })

  /** PBT-08 — nenhuma entrada válida some, nenhuma inválida vira zero. */
  it('propriedade: entrada válida é interpretada, inválida é recusada', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          validMoneyInput().map((input) => ({ ...input, valid: true as const })),
          // Entrada em branco fica de fora: campo vazio não é engano de
          // digitação, é campo ainda não preenchido — e a mensagem correta
          // ali é a instrução, não a recusa. O caso vazio tem teste próprio.
          invalidMoneyInput()
            .filter((text) => text.trim() !== '')
            .map((text) => ({ text, expected: null, valid: false as const })),
        ),
        async (input) => {
          const user = userEvent.setup()
          const { unmount } = render(
            <AmountField name="amount" label="Mensalidade" data-testid="amount" />,
          )

          try {
            await user.clear(screen.getByTestId('amount-input'))
            await user.type(screen.getByTestId('amount-input'), input.text)

            const preview = screen.getByTestId('amount-preview')

            if (input.valid) {
              expect(preview).toHaveTextContent(asPlainText(input.expected))
            } else {
              expect(preview).toHaveTextContent('Não entendi este valor')
            }
          } finally {
            unmount()
          }
        },
      ),
      { numRuns: 25 },
    )
  })
})

