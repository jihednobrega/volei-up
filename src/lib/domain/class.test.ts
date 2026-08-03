import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import {
  MAX_CLASS_DAYS,
  areValidClassDays,
  isValidPriceTier,
  isVisibleToAnyTeacher,
  missingPriceTiers,
  priceFor,
  priceTableCovers,
} from './class'
import { classDays, classWithPrices } from './generators'

const TABLE = [
  { dayCount: 1, amount: 15_000 },
  { dayCount: 2, amount: 25_000 },
  { dayCount: 3, amount: 33_000 },
]

describe('class — exemplos', () => {
  it('aceita de 1 a 7 dias, sem repetição', () => {
    expect(areValidClassDays(['TUESDAY'])).toBe(true)
    expect(areValidClassDays(['TUESDAY', 'THURSDAY'])).toBe(true)
  })

  it('recusa lista vazia', () => {
    expect(areValidClassDays([])).toBe(false)
  })

  it('recusa dia repetido', () => {
    expect(areValidClassDays(['TUESDAY', 'TUESDAY'])).toBe(false)
  })

  it('resolve o preço pela quantidade de dias', () => {
    expect(priceFor(TABLE, 1)).toBe(15_000)
    expect(priceFor(TABLE, 2)).toBe(25_000)
  })

  it('devolve null para quantidade sem linha na tabela', () => {
    // RN-71. Devolver zero faria uma matrícula sem preço definido virar
    // silenciosamente uma isenção.
    expect(priceFor(TABLE, 4)).toBeNull()
  })

  it('não impõe proporcionalidade', () => {
    // Duas vezes por semana custa menos que o dobro — é como escolas cobram.
    // Uma regra de proporcionalidade impediria a política real da escola.
    expect(priceFor(TABLE, 2)).toBeLessThan((priceFor(TABLE, 1) as number) * 2)
  })

  it('verifica se a tabela cobre todas as quantidades contratáveis', () => {
    expect(priceTableCovers(TABLE, 3)).toBe(true)
    expect(priceTableCovers(TABLE, 4)).toBe(false)
  })

  it('indica quais quantidades faltam', () => {
    expect(missingPriceTiers(TABLE, 5)).toEqual([4, 5])
    expect(missingPriceTiers(TABLE, 3)).toEqual([])
  })

  it('aceita preço zero, que significa isenção pela turma', () => {
    expect(isValidPriceTier({ dayCount: 1, amount: 0 }, 3)).toBe(true)
  })

  it('recusa preço negativo', () => {
    expect(isValidPriceTier({ dayCount: 1, amount: -100 }, 3)).toBe(false)
  })

  it('recusa quantidade fora da faixa da turma', () => {
    expect(isValidPriceTier({ dayCount: 4, amount: 10_000 }, 3)).toBe(false)
    expect(isValidPriceTier({ dayCount: 0, amount: 10_000 }, 3)).toBe(false)
  })

  it('turma sem professor não aparece para nenhum professor', () => {
    // RN-66, consequência da decisão Q8=A. Precisa estar visível na
    // interface, senão o dono lê como defeito.
    expect(isVisibleToAnyTeacher(null)).toBe(false)
    expect(isVisibleToAnyTeacher('user-1')).toBe(true)
  })
})

describe('class — propriedades (PBT-03)', () => {
  it('todo conjunto de dias sem repetição e não vazio é válido', () => {
    fc.assert(
      fc.property(classDays(), (days) => {
        expect(areValidClassDays(days)).toBe(true)
        expect(days.length).toBeLessThanOrEqual(MAX_CLASS_DAYS)
      }),
    )
  })

  it('priceFor devolve valor apenas para quantidades presentes na tabela', () => {
    fc.assert(
      fc.property(classWithPrices(), fc.integer({ min: 0, max: 10 }), ({ prices }, dayCount) => {
        const result = priceFor(prices, dayCount)
        const exists = prices.some((row) => row.dayCount === dayCount)

        if (exists) {
          expect(result).not.toBeNull()
        } else {
          expect(result).toBeNull()
        }
      }),
    )
  })

  it('uma tabela gerada para N dias cobre todas as quantidades de 1 a N', () => {
    fc.assert(
      fc.property(classWithPrices(), ({ days, prices }) => {
        expect(priceTableCovers(prices, days.length)).toBe(true)
        expect(missingPriceTiers(prices, days.length)).toEqual([])
      }),
    )
  })

  it('nenhum preço da tabela é negativo', () => {
    fc.assert(
      fc.property(classWithPrices(), ({ days, prices }) => {
        for (const tier of prices) {
          expect(isValidPriceTier(tier, days.length)).toBe(true)
        }
      }),
    )
  })

  it('faltar uma quantidade sempre invalida a cobertura', () => {
    fc.assert(
      fc.property(classWithPrices(), ({ days, prices }) => {
        if (prices.length < 2) return
        const incomplete = prices.slice(0, -1)
        expect(priceTableCovers(incomplete, days.length)).toBe(false)
      }),
    )
  })
})

describe('isValidPriceTier — casos de borda numéricos', () => {
  it('recusa quantidade de dias fracionária', () => {
    expect(isValidPriceTier({ dayCount: 1.5, amount: 12000 }, 3)).toBe(false)
  })

  it('recusa valor fracionário em centavos', () => {
    // INV-04: centavos são inteiros. Um valor com fração indica que alguém
    // converteu de decimal em algum ponto do caminho.
    expect(isValidPriceTier({ dayCount: 1, amount: 12000.5 }, 3)).toBe(false)
  })

  it('recusa valor negativo', () => {
    expect(isValidPriceTier({ dayCount: 1, amount: -1 }, 3)).toBe(false)
  })

  it('aceita valor zero — a isenção é política válida da escola', () => {
    expect(isValidPriceTier({ dayCount: 1, amount: 0 }, 3)).toBe(true)
  })
})
