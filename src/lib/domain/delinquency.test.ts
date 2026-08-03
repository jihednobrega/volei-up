import { describe, expect, it } from 'vitest'
import fc from 'fast-check'

import { isOverdue, pendingMonths, sortByOldest } from './delinquency'
import { monthKey } from './payment'
import { enrollmentWithDueDay } from './generators'

/**
 * =============================================================================
 * NÚCLEO DE INADIMPLÊNCIA — U4
 * =============================================================================
 *
 * Reaproveita `settlementOf` da U3. Duas exclusões merecem teste próprio:
 * o isento (RN-168) e a matrícula encerrada (RN-169) — ambas produziriam
 * cobrança indevida se falhassem.
 * =============================================================================
 */

const jan = new Date(Date.UTC(2026, 0, 1, 12))
const mar = new Date(Date.UTC(2026, 2, 1, 12))
const apr = new Date(Date.UTC(2026, 3, 1, 12))
const may20 = new Date(Date.UTC(2026, 4, 20, 12))

const paid = (amount: number) => ({ amount, reversedAt: null })

const enrollment = (overrides = {}) => ({
  active: true,
  startedAt: mar,
  endedAt: null,
  dueDay: 10,
  ...overrides,
})

const fixedAmount = () => 15000
const noPayments = new Map<string, { amount: number; reversedAt: Date | null }[]>()

describe('isOverdue', () => {
  it('não está vencido no próprio dia', () => {
    // A pessoa ainda tem o dia inteiro para pagar (RN-167).
    expect(isOverdue(mar, 10, new Date(Date.UTC(2026, 2, 10, 8)))).toBe(false)
    expect(isOverdue(mar, 10, new Date(Date.UTC(2026, 2, 10, 23, 59)))).toBe(false)
  })

  it('está vencido no dia seguinte', () => {
    expect(isOverdue(mar, 10, new Date(Date.UTC(2026, 2, 11, 0, 1)))).toBe(true)
  })

  it('não está vencido antes', () => {
    expect(isOverdue(mar, 10, new Date(Date.UTC(2026, 2, 5, 12)))).toBe(false)
  })

  it('usa o último dia do mês quando o vencimento não existe', () => {
    const feb = new Date(Date.UTC(2026, 1, 1, 12))
    expect(isOverdue(feb, 31, new Date(Date.UTC(2026, 1, 28, 12)))).toBe(false)
    expect(isOverdue(feb, 31, new Date(Date.UTC(2026, 2, 1, 12)))).toBe(true)
  })
})

describe('pendingMonths', () => {
  it('acusa os meses vencidos e não pagos', () => {
    const result = pendingMonths(enrollment(), noPayments, fixedAmount, null, may20)

    expect(result.map((p) => monthKey(p.month))).toEqual(['2026-03', '2026-04', '2026-05'])
  })

  it('não acusa mês quitado', () => {
    const payments = new Map([['2026-03', [paid(15000)]]])
    const result = pendingMonths(enrollment(), payments, fixedAmount, null, may20)

    expect(result.map((p) => monthKey(p.month))).not.toContain('2026-03')
  })

  it('acusa mês parcial, com o quanto falta', () => {
    const payments = new Map([['2026-03', [paid(10000)]]])
    const result = pendingMonths(enrollment(), payments, fixedAmount, null, may20)

    const march = result.find((p) => monthKey(p.month) === '2026-03')
    expect(march?.remaining).toBe(5000)
    expect(march?.received).toBe(10000)
  })

  /**
   * ⚠️ RN-168 — a isenção é por mês, não por matrícula.
   *
   * Consequência da D-22: a situação já é derivada mês a mês. Um aluno com
   * bolsa em março e mensalidade em abril tem março fora e abril dentro.
   */
  it('não acusa mês isento, mas acusa os demais', () => {
    const amountAt = (month: Date) => (monthKey(month) === '2026-03' ? 0 : 15000)
    const result = pendingMonths(enrollment(), noPayments, amountAt, null, may20)

    expect(result.map((p) => monthKey(p.month))).toEqual(['2026-04', '2026-05'])
  })

  /** ⚠️ RN-169 — matrícula encerrada não deve pendência futura. */
  it('não acusa mês posterior ao encerramento', () => {
    const ended = enrollment({ endedAt: apr, active: false })
    const result = pendingMonths(ended, noPayments, fixedAmount, null, may20)

    expect(result.map((p) => monthKey(p.month))).toEqual(['2026-03', '2026-04'])
  })

  /** RN-171 — o que ficou nas planilhas não gera cobrança. */
  it('não acusa mês anterior à data de corte', () => {
    const early = enrollment({ startedAt: jan })
    const cutoff = new Date(Date.UTC(2026, 2, 15, 12))
    const result = pendingMonths(early, noPayments, fixedAmount, cutoff, may20)

    expect(result.map((p) => monthKey(p.month))).toEqual(['2026-03', '2026-04', '2026-05'])
  })

  it('não acusa mês cujo vencimento ainda não chegou', () => {
    const beforeDue = new Date(Date.UTC(2026, 2, 5, 12))
    expect(pendingMonths(enrollment(), noPayments, fixedAmount, null, beforeDue)).toEqual([])
  })

  it('ignora pagamento estornado ao decidir a pendência', () => {
    const payments = new Map([['2026-03', [{ amount: 15000, reversedAt: new Date() }]]])
    const result = pendingMonths(enrollment(), payments, fixedAmount, null, may20)

    expect(result.map((p) => monthKey(p.month))).toContain('2026-03')
  })
})

describe('sortByOldest', () => {
  it('ordena do mês mais antigo para o mais recente', () => {
    const sorted = sortByOldest([{ month: may20 }, { month: mar }, { month: apr }])
    expect(sorted.map((p) => p.month.getUTCMonth())).toEqual([2, 3, 4])
  })
})

describe('propriedades', () => {
  /**
   * ⚠️ P-11 — matrícula isenta nunca aparece como pendente.
   *
   * Qualquer matrícula, qualquer configuração de datas: se o valor em vigor é
   * zero em todos os meses, a lista de pendências vem vazia.
   */
  it('P-11: matrícula isenta em todo mês nunca gera pendência', () => {
    fc.assert(
      fc.property(enrollmentWithDueDay(), (candidate) => {
        const result = pendingMonths(candidate, noPayments, () => 0, null, may20)
        expect(result).toEqual([])
      }),
    )
  })

  /**
   * P-12 — matrícula encerrada não gera pendência posterior ao encerramento.
   */
  it('P-12: nenhuma pendência ultrapassa a data de encerramento', () => {
    fc.assert(
      fc.property(enrollmentWithDueDay(), (candidate) => {
        const result = pendingMonths(candidate, noPayments, fixedAmount, null, may20)

        const { endedAt } = candidate
        if (endedAt === null) return

        for (const pending of result) {
          expect(pending.month.getTime()).toBeLessThanOrEqual(
            new Date(
              Date.UTC(endedAt.getUTCFullYear(), endedAt.getUTCMonth(), 1, 12),
            ).getTime(),
          )
        }
      }),
    )
  })

  it('P-11b: o que falta nunca é negativo nem maior que o devido', () => {
    fc.assert(
      fc.property(enrollmentWithDueDay(), (candidate) => {
        const result = pendingMonths(candidate, noPayments, fixedAmount, null, may20)

        for (const pending of result) {
          expect(pending.remaining).toBeGreaterThan(0)
          expect(pending.remaining).toBeLessThanOrEqual(pending.amountInForce)
        }
      }),
    )
  })
})
