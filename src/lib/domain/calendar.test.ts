import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import {
  compareMonths,
  daysInMonth,
  isDueOn,
  monthRange,
  normalizeRange,
  referenceMonthOf,
  resolveDayOfMonth,
  weekdayOf,
} from './calendar'
import { dayOfMonth, realisticDate, referenceMonth } from './generators'

describe('calendar — exemplos', () => {
  it('resolve o dia da semana no fuso da escola', () => {
    // 2026-07-31 é uma sexta-feira no Brasil.
    expect(weekdayOf(new Date('2026-07-31T12:00:00Z'))).toBe('FRIDAY')
  })

  it('usa o fuso da escola, não o UTC', () => {
    // 2026-08-01T01:00Z ainda é 31/07 às 22h em São Paulo.
    // Sem o tratamento de fuso, o professor às 22h de sexta veria a lista
    // de sábado.
    expect(weekdayOf(new Date('2026-08-01T01:00:00Z'))).toBe('FRIDAY')
  })

  it('conta os dias do mês, inclusive em ano bissexto', () => {
    expect(daysInMonth({ year: 2026, month: 2 })).toBe(28)
    expect(daysInMonth({ year: 2028, month: 2 })).toBe(29)
    expect(daysInMonth({ year: 2026, month: 4 })).toBe(30)
    expect(daysInMonth({ year: 2026, month: 12 })).toBe(31)
  })

  it('resolve vencimento 31 para o último dia do mês', () => {
    // RN-45. Sem esta regra, um aluno com vencimento no dia 31 nunca
    // venceria em fevereiro, abril, junho, setembro e novembro —
    // cinco meses por ano sem cobrança.
    expect(resolveDayOfMonth(31, { year: 2026, month: 2 }).getDate()).toBe(28)
    expect(resolveDayOfMonth(31, { year: 2028, month: 2 }).getDate()).toBe(29)
    expect(resolveDayOfMonth(31, { year: 2026, month: 4 }).getDate()).toBe(30)
    expect(resolveDayOfMonth(31, { year: 2026, month: 3 }).getDate()).toBe(31)
  })

  it('identifica vencimento na data de referência', () => {
    expect(isDueOn(10, new Date('2026-07-10T09:00:00-03:00'))).toBe(true)
    expect(isDueOn(10, new Date('2026-07-11T09:00:00-03:00'))).toBe(false)
  })

  it('considera vencimento 31 devido no último dia de fevereiro', () => {
    expect(isDueOn(31, new Date('2026-02-28T09:00:00-03:00'))).toBe(true)
  })

  it('devolve o mês de referência de uma data', () => {
    expect(referenceMonthOf(new Date('2026-07-31T12:00:00-03:00'))).toEqual({
      year: 2026,
      month: 7,
    })
  })

  it('inverte intervalo informado fora de ordem', () => {
    // O relatório não deve falhar porque o dono escolheu as datas invertidas.
    const a = new Date('2026-07-31T00:00:00Z')
    const b = new Date('2026-07-01T00:00:00Z')
    const range = normalizeRange(a, b)
    expect(range.start.getTime()).toBeLessThanOrEqual(range.end.getTime())
    expect(range.start).toEqual(b)
  })

  it('compara meses de referência', () => {
    expect(compareMonths({ year: 2026, month: 1 }, { year: 2026, month: 2 })).toBeLessThan(0)
    expect(compareMonths({ year: 2027, month: 1 }, { year: 2026, month: 12 })).toBeGreaterThan(0)
    expect(compareMonths({ year: 2026, month: 5 }, { year: 2026, month: 5 })).toBe(0)
  })
})

describe('calendar — propriedades (PBT-03)', () => {
  it('toda data mapeia para exatamente um dia da semana', () => {
    const valid = new Set([
      'MONDAY',
      'TUESDAY',
      'WEDNESDAY',
      'THURSDAY',
      'FRIDAY',
      'SATURDAY',
      'SUNDAY',
    ])
    fc.assert(
      fc.property(realisticDate(), (date) => {
        expect(valid.has(weekdayOf(date))).toBe(true)
      }),
    )
  })

  it('resolveDayOfMonth sempre devolve uma data existente naquele mês', () => {
    // Cobre todo dia de 1 a 31 contra todo mês, inclusive fevereiro
    // bissexto — que é onde a regra realmente quebra.
    fc.assert(
      fc.property(dayOfMonth(), referenceMonth(), (day, month) => {
        const resolved = resolveDayOfMonth(day, month)
        const last = daysInMonth(month)

        expect(resolved.getDate()).toBeGreaterThanOrEqual(1)
        expect(resolved.getDate()).toBeLessThanOrEqual(last)
        expect(resolved.getMonth() + 1).toBe(month.month)
        expect(resolved.getFullYear()).toBe(month.year)
      }),
    )
  })

  it('resolveDayOfMonth preserva o dia quando ele existe no mês', () => {
    fc.assert(
      fc.property(dayOfMonth(), referenceMonth(), (day, month) => {
        if (day <= daysInMonth(month)) {
          expect(resolveDayOfMonth(day, month).getDate()).toBe(day)
        }
      }),
    )
  })

  it('monthRange sempre devolve início menor ou igual ao fim', () => {
    fc.assert(
      fc.property(referenceMonth(), (month) => {
        const { start, end } = monthRange(month)
        expect(start.getTime()).toBeLessThanOrEqual(end.getTime())
      }),
    )
  })

  it('monthRange cobre o mês inteiro', () => {
    fc.assert(
      fc.property(referenceMonth(), (month) => {
        const { start, end } = monthRange(month)
        expect(start.getDate()).toBe(1)
        expect(end.getDate()).toBe(daysInMonth(month))
      }),
    )
  })

  it('normalizeRange sempre devolve início menor ou igual ao fim', () => {
    fc.assert(
      fc.property(realisticDate(), realisticDate(), (a, b) => {
        const { start, end } = normalizeRange(a, b)
        expect(start.getTime()).toBeLessThanOrEqual(end.getTime())
      }),
    )
  })

  it('compareMonths é antissimétrico', () => {
    fc.assert(
      fc.property(referenceMonth(), referenceMonth(), (a, b) => {
        // ⚠️ A comparação é feita com `===`, não com `toBe`.
        //
        // `toBe` usa `Object.is`, para o qual `+0` e `-0` são valores
        // distintos. Com dois meses iguais, `Math.sign` devolve `+0` de um
        // lado e a negação produz `-0` do outro — e o teste falharia sobre um
        // código correto.
        expect(Math.sign(compareMonths(a, b)) === -Math.sign(compareMonths(b, a))).toBe(true)
      }),
    )
  })
})
