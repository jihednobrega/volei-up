import { describe, expect, it } from 'vitest'
import fc from 'fast-check'

import {
  attributionMonth,
  backdatedRevenue,
  belongsToPeriod,
  comparePeriods,
  countExempt,
  isBackdatedSettlement,
  monthKey,
  revenueByClass,
  revenueInPeriod,
} from './reporting'
import { paymentMix } from './generators'

/**
 * =============================================================================
 * NÚCLEO DE RELATÓRIOS — U4
 * =============================================================================
 *
 * Visão de competência com duas exceções. A propriedade P-16 é a que garante
 * que os números fecham: todo pagamento cai em **exatamente um** mês.
 * =============================================================================
 */

const cutoff = new Date(Date.UTC(2026, 2, 15, 12)) // 15 de março
const jan = new Date(Date.UTC(2026, 0, 1, 12))
const feb = new Date(Date.UTC(2026, 1, 1, 12))
const mar = new Date(Date.UTC(2026, 2, 1, 12))
const apr = new Date(Date.UTC(2026, 3, 1, 12))
const may = new Date(Date.UTC(2026, 4, 1, 12))

const monthly = (referenceMonth: Date, paidAt: Date, amount = 15000) => ({
  type: 'MONTHLY_FEE' as const,
  amount,
  paidAt,
  referenceMonth,
  reversedAt: null,
})

const fee = (paidAt: Date, amount = 10000) => ({
  type: 'ENROLLMENT_FEE' as const,
  amount,
  paidAt,
  referenceMonth: null,
  reversedAt: null,
})

// =============================================================================
// attributionMonth — a função que concentra a decisão
// =============================================================================

describe('attributionMonth', () => {
  it('atribui a mensalidade ao mês de referência, não ao do pagamento', () => {
    // Pago em maio, referente a abril: conta em abril.
    const month = attributionMonth(monthly(apr, may), cutoff)
    expect(monthKey(month)).toBe('2026-04')
  })

  /**
   * ⚠️ RN-157 — sem esta exceção, a taxa sumiria de todos os relatórios.
   *
   * Ela não tem mês de referência (RN-109). Pela regra geral cairia em nulo, e
   * a US-11 exige literalmente que a taxa seja contabilizada como receita.
   */
  it('atribui a taxa ao mês do recebimento', () => {
    expect(monthKey(attributionMonth(fee(may), cutoff))).toBe('2026-05')
  })

  /**
   * ⚠️ RN-158 — o que ficou nas planilhas não reconstrói o passado.
   */
  it('reagrupa referência anterior ao corte no mês do corte', () => {
    // Referente a janeiro, pago em maio, com corte em março: conta em março.
    expect(monthKey(attributionMonth(monthly(jan, may), cutoff))).toBe('2026-03')
  })

  it('não reagrupa o próprio mês do corte', () => {
    // A comparação é por mês: março inteiro pertence ao corte de 15/03.
    expect(monthKey(attributionMonth(monthly(mar, may), cutoff))).toBe('2026-03')
  })

  it('ignora a regra do corte quando não há corte registrado', () => {
    // Estado normal em homologação — o sistema não inventa uma fronteira.
    expect(monthKey(attributionMonth(monthly(jan, may), null))).toBe('2026-01')
  })

  it('usa a data do pagamento quando a mensalidade não tem referência', () => {
    const orphan = { ...monthly(mar, may), referenceMonth: null }
    expect(monthKey(attributionMonth(orphan, null))).toBe('2026-05')
  })
})

describe('isBackdatedSettlement', () => {
  it('reconhece a mensalidade anterior ao corte', () => {
    expect(isBackdatedSettlement(monthly(jan, may), cutoff)).toBe(true)
  })

  it('não marca a taxa como retroativa', () => {
    expect(isBackdatedSettlement(fee(may), cutoff)).toBe(false)
  })

  it('não marca nada sem data de corte', () => {
    expect(isBackdatedSettlement(monthly(jan, may), null)).toBe(false)
  })
})

// =============================================================================
// Somatórias
// =============================================================================

describe('revenueInPeriod', () => {
  it('soma o que pertence ao período', () => {
    const payments = [monthly(apr, may), monthly(apr, may, 12000), monthly(feb, feb)]
    expect(revenueInPeriod(payments, apr, apr, null)).toBe(27000)
  })

  it('descarta estornados', () => {
    const payments = [monthly(apr, may), { ...monthly(apr, may), reversedAt: new Date() }]
    expect(revenueInPeriod(payments, apr, apr, null)).toBe(15000)
  })

  it('inclui o retroativo no mês do corte', () => {
    const payments = [monthly(jan, may, 45000)]
    expect(revenueInPeriod(payments, mar, mar, cutoff)).toBe(45000)
    // E não aparece em janeiro.
    expect(revenueInPeriod(payments, jan, jan, cutoff)).toBe(0)
  })
})

describe('revenueByClass', () => {
  const withClass = (classId: string, referenceMonth: Date, amount: number) => ({
    ...monthly(referenceMonth, referenceMonth, amount),
    classId,
  })

  it('agrupa por turma', () => {
    const totals = revenueByClass(
      [withClass('c1', apr, 15000), withClass('c1', apr, 12000), withClass('c2', apr, 18000)],
      ['c1', 'c2'],
      apr,
      apr,
      null,
    )

    expect(totals.get('c1')).toBe(27000)
    expect(totals.get('c2')).toBe(18000)
  })

  /**
   * Turma sem receita aparece com zero, não some.
   *
   * Sumir faria o dono achar que a turma deixou de existir. Zero é
   * informação — ninguém pagou.
   */
  it('mantém turma sem receita, com zero', () => {
    const totals = revenueByClass([withClass('c1', apr, 15000)], ['c1', 'c2', 'c3'], apr, apr, null)

    expect(totals.get('c2')).toBe(0)
    expect(totals.get('c3')).toBe(0)
    expect([...totals.keys()]).toHaveLength(3)
  })

  it('reflete o que foi pago, não o preço de tabela', () => {
    // Critério de aceite da US-17: turma com desconto e isento gera menos.
    const totals = revenueByClass(
      [withClass('c1', apr, 15000), withClass('c1', apr, 7500), withClass('c1', apr, 0)],
      ['c1'],
      apr,
      apr,
      null,
    )

    expect(totals.get('c1')).toBe(22500)
  })
})

describe('backdatedRevenue', () => {
  it('isola o que veio de antes do corte', () => {
    const payments = [monthly(jan, may, 45000), monthly(mar, mar, 15000)]

    expect(backdatedRevenue(payments, mar, mar, cutoff)).toBe(45000)
    expect(revenueInPeriod(payments, mar, mar, cutoff)).toBe(60000)
  })

  it('devolve zero quando não há retroativo', () => {
    expect(backdatedRevenue([monthly(mar, mar)], mar, mar, cutoff)).toBe(0)
  })
})

// =============================================================================
// Comparação e isentos
// =============================================================================

describe('comparePeriods', () => {
  it('calcula a diferença absoluta', () => {
    const result = comparePeriods(
      { income: 516000, spent: 320000, result: 196000 },
      { income: 480000, spent: 310000, result: 170000 },
    )

    expect(result.incomeDelta).toBe(36000)
    expect(result.resultDelta).toBe(26000)
  })

  it('devolve diferença negativa quando o mês piorou', () => {
    const result = comparePeriods(
      { income: 400000, spent: 420000, result: -20000 },
      { income: 480000, spent: 310000, result: 170000 },
    )

    expect(result.resultDelta).toBe(-190000)
  })

  it('funciona no primeiro mês, com base zero', () => {
    // Sem percentual: variação sobre base zero seria infinita ou indefinida.
    const result = comparePeriods(
      { income: 516000, spent: 0, result: 516000 },
      { income: 0, spent: 0, result: 0 },
    )

    expect(result.incomeDelta).toBe(516000)
  })
})

describe('countExempt', () => {
  it('conta e lista os isentos', () => {
    const result = countExempt([
      { studentName: 'Lucas', className: 'Iniciante', amountInForce: 0 },
      { studentName: 'Ana', className: 'Avançada', amountInForce: 18000 },
      { studentName: 'Bruna', className: 'Iniciante', amountInForce: 0 },
    ])

    expect(result.total).toBe(2)
    expect(result.students.map((s) => s.studentName)).toEqual(['Lucas', 'Bruna'])
  })

  it('devolve zero sem isentos', () => {
    expect(countExempt([{ studentName: 'Ana', className: 'A', amountInForce: 18000 }]).total).toBe(
      0,
    )
  })
})

// =============================================================================
// PROPRIEDADES
// =============================================================================

describe('propriedades', () => {
  /**
   * ⚠️ P-16 — A PROPRIEDADE QUE SUSTENTA O RELATÓRIO INTEIRO
   *
   * Se um pagamento pudesse cair em dois meses, a soma dos meses passaria da
   * receita real. Se pudesse cair em nenhum — o caso da taxa sem a exceção da
   * RN-157 —, ficaria abaixo.
   *
   * É a propriedade que garante que os números fecham.
   */
  it('P-16: todo pagamento é atribuído a exatamente um mês', () => {
    fc.assert(
      fc.property(paymentMix(), (payments) => {
        for (const payment of payments) {
          const month = attributionMonth(payment, cutoff)

          expect(month).toBeInstanceOf(Date)
          expect(Number.isNaN(month.getTime())) .toBe(false)
          // Sempre o primeiro dia do mês, para que a chave seja estável.
          expect(month.getUTCDate()).toBe(1)
        }
      }),
    )
  })

  /** P-14 — a soma por turma bate com o total do período. */
  it('P-14: soma das turmas = receita total do período', () => {
    fc.assert(
      fc.property(paymentMix(), (payments) => {
        const classIds = ['c1', 'c2', 'c3']
        const from = new Date(Date.UTC(2025, 0, 1, 12))
        const to = new Date(Date.UTC(2027, 11, 1, 12))

        const byClass = [...revenueByClass(payments, classIds, from, to, cutoff).values()].reduce(
          (total, value) => total + value,
          0,
        )

        expect(byClass).toBe(revenueInPeriod(payments, from, to, cutoff))
      }),
    )
  })

  /**
   * ⚠️ P-15 — nenhum valor é atribuído a mês anterior à data de corte.
   *
   * É o INV-07 expresso como propriedade: o sistema não reconstrói períodos
   * que ficaram nas planilhas.
   */
  it('P-15: nenhuma atribuição cai antes do mês do corte', () => {
    fc.assert(
      fc.property(paymentMix(), (payments) => {
        for (const payment of payments) {
          // A taxa é exceção declarada: ela conta quando entra, e pode ter
          // entrado antes do corte.
          if (payment.type === 'ENROLLMENT_FEE') continue

          const month = attributionMonth(payment, cutoff)
          expect(month.getTime()).toBeGreaterThanOrEqual(
            new Date(Date.UTC(2026, 2, 1, 12)).getTime(),
          )
        }
      }),
    )
  })

  it('P-14b: pagamento fora do período nunca entra na soma', () => {
    fc.assert(
      fc.property(paymentMix(), (payments) => {
        const total = revenueInPeriod(payments, apr, apr, cutoff)

        const manual = payments
          .filter((payment) => payment.reversedAt === null)
          .filter((payment) => belongsToPeriod(payment, apr, apr, cutoff))
          .reduce((sum, payment) => sum + payment.amount, 0)

        expect(total).toBe(manual)
      }),
    )
  })
})

describe('isBackdatedSettlement — mensalidade sem mês de referência', () => {
  /**
   * Caso raro mas alcançável: mensalidade gravada sem mês, por dado antigo ou
   * importação. Cai na data de recebimento, como a taxa — e a marcação de
   * retroativo segue a mesma base.
   */
  it('usa a data de recebimento quando falta o mês de referência', () => {
    const orphan = {
      type: 'MONTHLY_FEE' as const,
      amount: 15000,
      paidAt: new Date(Date.UTC(2026, 0, 20, 12)),
      referenceMonth: null,
      reversedAt: null,
    }

    // Recebido em janeiro, corte em março: é retroativo.
    expect(isBackdatedSettlement(orphan, cutoff)).toBe(true)

    const later = { ...orphan, paidAt: new Date(Date.UTC(2026, 4, 20, 12)) }
    expect(isBackdatedSettlement(later, cutoff)).toBe(false)
  })
})

describe('revenueByClass — turma fora da lista', () => {
  /**
   * Uma turma inativada continua tendo os pagamentos que recebeu no período.
   *
   * Ela não vem na lista de turmas ativas, mas a receita dela é real e precisa
   * entrar no total — senão a soma por turma deixaria de bater com a receita
   * do período, quebrando a propriedade P-14.
   */
  it('inclui pagamento de turma ausente da lista', () => {
    const payment = {
      ...monthly(apr, apr, 9000),
      classId: 'turma-inativada',
    }

    const totals = revenueByClass([payment], ['c1'], apr, apr, null)

    expect(totals.get('c1')).toBe(0)
    expect(totals.get('turma-inativada')).toBe(9000)

    const soma = [...totals.values()].reduce((a, b) => a + b, 0)
    expect(soma).toBe(revenueInPeriod([payment], apr, apr, null))
  })
})

describe('revenueByClass — recorte de período', () => {
  it('descarta pagamento de outro mês', () => {
    const inPeriod = { ...monthly(apr, apr, 15000), classId: 'c1' }
    const outside = { ...monthly(feb, feb, 99000), classId: 'c1' }

    const totals = revenueByClass([inPeriod, outside], ['c1'], apr, apr, null)

    // Só o de abril entra; o de fevereiro fica fora do recorte.
    expect(totals.get('c1')).toBe(15000)
  })
})
