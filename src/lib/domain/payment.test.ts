import { describe, expect, it } from 'vitest'
import fc from 'fast-check'

import {
  activePayments,
  firstOpenMonth,
  hasEnrollmentFee,
  isBeforeCutoff,
  isReversed,
  monthKey,
  monthsBetween,
  remainingFor,
  requiresReferenceMonth,
  settlementOf,
  startOfMonth,
  totalReceived,
} from './payment'
import {
  amountHistory,
  paymentSet,
  referenceMonthAroundCutoff,
  settlementScenario,
} from './generators'

/**
 * =============================================================================
 * NÚCLEO DE PAGAMENTO — U3
 * =============================================================================
 *
 * Toda a regra financeira da escola passa por aqui. A U4 inteira — lista de
 * inadimplentes, aviso de vencimento, relatório por turma — consome estas
 * funções sem recalcular nada.
 *
 * Um erro neste arquivo não produz uma tela confusa. Produz um número errado
 * num relatório que o cliente confere, e destrói a confiança no sistema
 * inteiro.
 * =============================================================================
 */

const march = new Date(Date.UTC(2026, 2, 1, 12))
const april = new Date(Date.UTC(2026, 3, 1, 12))
const may = new Date(Date.UTC(2026, 4, 1, 12))

const paid = (amount: number) => ({ amount, reversedAt: null })
const reversed = (amount: number) => ({ amount, reversedAt: new Date() })

describe('isReversed e activePayments', () => {
  it('reconhece pagamento estornado', () => {
    expect(isReversed(reversed(15000))).toBe(true)
    expect(isReversed(paid(15000))).toBe(false)
  })

  it('trata ausência e nulo como não estornado', () => {
    expect(isReversed({ amount: 100 })).toBe(false)
    expect(isReversed({ amount: 100, reversedAt: null })).toBe(false)
  })

  it('remove os estornados da lista ativa', () => {
    const result = activePayments([paid(100), reversed(200), paid(300)])
    expect(result.map((payment) => payment.amount)).toEqual([100, 300])
  })
})

describe('totalReceived', () => {
  it('soma apenas os ativos', () => {
    expect(totalReceived([paid(15000), reversed(15000), paid(5000)])).toBe(20000)
  })

  it('devolve zero em lista vazia', () => {
    expect(totalReceived([])).toBe(0)
  })

  it('devolve zero quando tudo foi estornado', () => {
    expect(totalReceived([reversed(15000), reversed(5000)])).toBe(0)
  })
})

// =============================================================================
// settlementOf — a função central
// =============================================================================

describe('settlementOf', () => {
  it('quita quando o pago iguala o devido', () => {
    expect(settlementOf([paid(15000)], 15000)).toBe('SETTLED')
  })

  it('quita quando o pago supera o devido', () => {
    expect(settlementOf([paid(20000)], 15000)).toBe('SETTLED')
  })

  it('quita pela soma de pagamentos parciais', () => {
    expect(settlementOf([paid(10000), paid(5000)], 15000)).toBe('SETTLED')
  })

  it('marca parcial quando falta', () => {
    expect(settlementOf([paid(10000)], 15000)).toBe('PARTIAL')
  })

  it('marca em aberto sem pagamento algum', () => {
    expect(settlementOf([], 15000)).toBe('OPEN')
  })

  it('volta a ficar em aberto quando o único pagamento é estornado', () => {
    expect(settlementOf([reversed(15000)], 15000)).toBe('OPEN')
  })

  /**
   * ⚠️ A VERIFICAÇÃO QUE TRAVA A ORDEM DOS RAMOS
   *
   * Matrícula isenta (valor em vigor zero, RN-78) e sem pagamento algum.
   *
   * Se alguém reordenar `settlementOf` colocando a comparação numérica antes
   * da verificação de lista vazia, `0 >= 0` classificaria este mês como
   * quitado — e ele sumiria da lista de pendências sem nunca ter sido pago.
   */
  it('mantém em aberto a matrícula isenta sem pagamento', () => {
    expect(settlementOf([], 0)).toBe('OPEN')
  })

  it('quita a matrícula isenta com pagamento de zero registrado', () => {
    // RN-106: zero é isenção conferida pelo dono, e é diferente de mês sem
    // pagamento algum.
    expect(settlementOf([paid(0)], 0)).toBe('SETTLED')
  })
})

describe('remainingFor', () => {
  it('devolve o que falta', () => {
    expect(remainingFor([paid(10000)], 15000)).toBe(5000)
  })

  it('devolve zero quando quitado', () => {
    expect(remainingFor([paid(15000)], 15000)).toBe(0)
  })

  it('devolve zero quando pagou a mais, sem gerar crédito', () => {
    expect(remainingFor([paid(20000)], 15000)).toBe(0)
  })

  it('ignora estornos ao calcular o que falta', () => {
    expect(remainingFor([paid(10000), reversed(5000)], 15000)).toBe(5000)
  })
})

// =============================================================================
// Mês de referência
// =============================================================================

describe('requiresReferenceMonth', () => {
  it('exige mês na mensalidade', () => {
    expect(requiresReferenceMonth('MONTHLY_FEE')).toBe(true)
  })

  it('não exige mês na taxa de matrícula', () => {
    expect(requiresReferenceMonth('ENROLLMENT_FEE')).toBe(false)
  })
})

describe('startOfMonth, monthKey e monthsBetween', () => {
  it('reduz qualquer data ao primeiro dia do mês', () => {
    expect(startOfMonth(new Date(Date.UTC(2026, 2, 27, 23))).toISOString()).toContain(
      '2026-03-01',
    )
  })

  it('produz chave estável de mês', () => {
    expect(monthKey(march)).toBe('2026-03')
    expect(monthKey(new Date(Date.UTC(2026, 11, 5, 12)))).toBe('2026-12')
  })

  it('inclui as duas pontas do intervalo', () => {
    expect(monthsBetween(march, may).map(monthKey)).toEqual([
      '2026-03',
      '2026-04',
      '2026-05',
    ])
  })

  it('devolve o próprio mês quando início e fim coincidem', () => {
    expect(monthsBetween(march, march).map(monthKey)).toEqual(['2026-03'])
  })

  it('devolve vazio quando a matrícula começa no futuro', () => {
    expect(monthsBetween(may, march)).toEqual([])
  })

  it('atravessa a virada de ano', () => {
    const from = new Date(Date.UTC(2026, 10, 1, 12))
    const to = new Date(Date.UTC(2027, 1, 1, 12))
    expect(monthsBetween(from, to).map(monthKey)).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ])
  })
})

describe('firstOpenMonth', () => {
  const fixedAmount = () => 15000

  it('devolve o primeiro mês não quitado', () => {
    const payments = new Map([['2026-03', [paid(15000)]]])
    const result = firstOpenMonth(march, may, payments, fixedAmount)
    expect(result === null ? null : monthKey(result)).toBe('2026-04')
  })

  it('devolve o mês parcial, não o seguinte', () => {
    const payments = new Map([
      ['2026-03', [paid(15000)]],
      ['2026-04', [paid(10000)]],
    ])
    const result = firstOpenMonth(march, may, payments, fixedAmount)
    expect(result === null ? null : monthKey(result)).toBe('2026-04')
  })

  it('devolve nulo quando está tudo em dia', () => {
    const payments = new Map([
      ['2026-03', [paid(15000)]],
      ['2026-04', [paid(15000)]],
      ['2026-05', [paid(15000)]],
    ])
    expect(firstOpenMonth(march, may, payments, fixedAmount)).toBeNull()
  })

  it('devolve o mês de início quando nada foi pago', () => {
    const result = firstOpenMonth(march, may, new Map(), fixedAmount)
    expect(result === null ? null : monthKey(result)).toBe('2026-03')
  })

  it('usa o valor de cada mês, não um valor único', () => {
    // Março vale 150,00 e está quitado; abril passou a valer 180,00 e o
    // pagamento de 150,00 não o quita.
    const payments = new Map([
      ['2026-03', [paid(15000)]],
      ['2026-04', [paid(15000)]],
    ])
    const amountAt = (month: Date) => (monthKey(month) === '2026-03' ? 15000 : 18000)

    const result = firstOpenMonth(march, april, payments, amountAt)
    expect(result === null ? null : monthKey(result)).toBe('2026-04')
  })
})

// =============================================================================
// Taxa de matrícula
// =============================================================================

describe('hasEnrollmentFee', () => {
  it('reconhece taxa registrada', () => {
    expect(
      hasEnrollmentFee([
        { amount: 15000, reversedAt: null, type: 'MONTHLY_FEE' },
        { amount: 10000, reversedAt: null, type: 'ENROLLMENT_FEE' },
      ]),
    ).toBe(true)
  })

  it('não confunde mensalidade com taxa', () => {
    expect(hasEnrollmentFee([{ amount: 15000, reversedAt: null, type: 'MONTHLY_FEE' }])).toBe(
      false,
    )
  })

  it('libera novo lançamento quando a taxa foi estornada', () => {
    expect(
      hasEnrollmentFee([
        { amount: 10000, reversedAt: new Date(), type: 'ENROLLMENT_FEE' },
      ]),
    ).toBe(false)
  })
})

// =============================================================================
// Data de corte
// =============================================================================

describe('isBeforeCutoff', () => {
  it('reconhece mês anterior ao corte', () => {
    expect(isBeforeCutoff(march, april)).toBe(true)
  })

  it('não considera anterior o próprio mês do corte', () => {
    // A comparação é por mês: março inteiro pertence ao corte de 15/03.
    expect(isBeforeCutoff(march, new Date(Date.UTC(2026, 2, 15, 12)))).toBe(false)
  })

  it('não considera anterior um mês posterior', () => {
    expect(isBeforeCutoff(may, april)).toBe(false)
  })
})

// =============================================================================
// PROPRIEDADES
// =============================================================================

describe('propriedades', () => {
  /** P-01 — a somatória exata, critério de aceite da US-14. */
  it('P-01: o total é a soma exata dos ativos, sem desvio de centavos', () => {
    fc.assert(
      fc.property(paymentSet(), (payments) => {
        const manual = payments
          .filter((payment) => payment.reversedAt === null)
          .reduce((total, payment) => total + payment.amount, 0)

        expect(totalReceived(payments)).toBe(manual)
        expect(Number.isInteger(totalReceived(payments))).toBe(true)
      }),
    )
  })

  /** P-02 e P-03 — classificação correta em todos os cenários. */
  it('P-02/P-03: a situação corresponde ao cenário construído', () => {
    fc.assert(
      fc.property(settlementScenario(), ({ payments, amountInForce, expected }) => {
        expect(settlementOf(payments, amountInForce)).toBe(expected)
      }),
    )
  })

  /** P-04 — estorno nunca aumenta o total. */
  it('P-04: estornar um pagamento nunca aumenta o total recebido', () => {
    fc.assert(
      fc.property(paymentSet(), fc.nat(), (payments, index) => {
        if (payments.length === 0) return

        const before = totalReceived(payments)
        const position = index % payments.length

        const after = payments.map((payment, i) =>
          i === position ? { ...payment, reversedAt: new Date() } : payment,
        )

        expect(totalReceived(after)).toBeLessThanOrEqual(before)
      }),
    )
  })

  /** P-05 — o que falta nunca é negativo. */
  it('P-05: o restante é sempre zero ou positivo, e zero quando quitado', () => {
    fc.assert(
      fc.property(settlementScenario(), ({ payments, amountInForce }) => {
        const remaining = remainingFor(payments, amountInForce)
        expect(remaining).toBeGreaterThanOrEqual(0)

        if (settlementOf(payments, amountInForce) === 'SETTLED') {
          expect(remaining).toBe(0)
        }
      }),
    )
  })

  /**
   * ⚠️ P-06 — A PROPRIEDADE QUE EU MAIS QUERO
   *
   * O erro que ela pega: usar o valor em vigor **de hoje** em vez do valor
   * vigente no mês de referência.
   *
   * Cenário: a mensalidade sobe de R$ 150,00 para R$ 180,00. Março foi pago
   * integralmente pelo valor da época. Se a situação de março for calculada
   * com o valor de abril, março vira parcial **para sempre**, e a família é
   * cobrada de uma diferença que nunca existiu.
   *
   * Um teste de exemplo com dados fixos passaria sem notar — é preciso variar
   * os valores para que o engano mude o resultado.
   */
  it('P-06: a situação de um mês não muda ao alterar o valor de outro mês', () => {
    fc.assert(
      fc.property(
        amountHistory(),
        ({ earlierMonth, laterMonth, earlierAmount, laterAmount }) => {
          const paymentsByMonth = new Map([
            [monthKey(earlierMonth), [paid(earlierAmount)]],
            [monthKey(laterMonth), [paid(laterAmount)]],
          ])

          const amountAt = (month: Date) =>
            monthKey(month) === monthKey(earlierMonth) ? earlierAmount : laterAmount

          // Cada mês, avaliado com o valor da própria época, está quitado.
          for (const month of [earlierMonth, laterMonth]) {
            const payments = paymentsByMonth.get(monthKey(month)) ?? []
            expect(settlementOf(payments, amountAt(month))).toBe('SETTLED')
          }

          // E o engano é detectável: avaliar o mês antigo com o valor novo
          // — que é sempre maior — produz resultado diferente.
          const earlierPayments = paymentsByMonth.get(monthKey(earlierMonth)) ?? []
          expect(settlementOf(earlierPayments, laterAmount)).toBe('PARTIAL')
        },
      ),
    )
  })

  /** Comparação por mês, não por dia (RN-135). */
  it('P-09: anterior ao corte é decidido por mês, não por dia', () => {
    fc.assert(
      fc.property(referenceMonthAroundCutoff(), ({ referenceMonth, cutoff, expectedBefore }) => {
        expect(isBeforeCutoff(referenceMonth, cutoff)).toBe(expectedBefore)
      }),
    )
  })
})
