import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import type { Weekday } from '@prisma/client'
import {
  amountInForce,
  canEndOn,
  daysBelongToClass,
  findScheduleConflicts,
  hasAtLeastOneDay,
  hasPendingAmount,
  isExempt,
  isInForceOn,
  isValidAmount,
  isValidDueDay,
  nextEffectiveDate,
  suggestedAmount,
  trainsOnDay,
} from './enrollment'
import { amountStateWithReference, classWithPrices, weekday } from './generators'

const CLASS_DAYS: Weekday[] = ['TUESDAY', 'THURSDAY']

describe('enrollment — dias (INV-01)', () => {
  it('aceita subconjunto dos dias da turma', () => {
    expect(daysBelongToClass(['TUESDAY'], CLASS_DAYS)).toBe(true)
    expect(daysBelongToClass(['TUESDAY', 'THURSDAY'], CLASS_DAYS)).toBe(true)
  })

  it('recusa dia que a turma não oferece', () => {
    // ⚠️ Sem esta regra, o aluno seria matriculado numa quinta em que a turma
    // não funciona — e nunca apareceria em lista nenhuma, sem ninguém
    // entender por quê.
    expect(daysBelongToClass(['MONDAY'], CLASS_DAYS)).toBe(false)
    expect(daysBelongToClass(['TUESDAY', 'MONDAY'], CLASS_DAYS)).toBe(false)
  })

  it('recusa conjunto vazio', () => {
    expect(daysBelongToClass([], CLASS_DAYS)).toBe(false)
    expect(hasAtLeastOneDay([])).toBe(false)
  })

  it('o cenário do Joãozinho e da Maria', () => {
    // Critério de aceite da US-13, escrito literalmente.
    const joaozinho: Weekday[] = ['TUESDAY']
    const maria: Weekday[] = ['TUESDAY', 'THURSDAY']

    expect(trainsOnDay(joaozinho, 'TUESDAY')).toBe(true)
    expect(trainsOnDay(joaozinho, 'THURSDAY')).toBe(false)

    expect(trainsOnDay(maria, 'TUESDAY')).toBe(true)
    expect(trainsOnDay(maria, 'THURSDAY')).toBe(true)
  })
})

describe('enrollment — valor (INV-02)', () => {
  it('sugere o valor pela quantidade de dias', () => {
    const table = [
      { dayCount: 1, amount: 15_000 },
      { dayCount: 2, amount: 25_000 },
    ]
    expect(suggestedAmount(table, ['TUESDAY'])).toBe(15_000)
    expect(suggestedAmount(table, ['TUESDAY', 'THURSDAY'])).toBe(25_000)
  })

  it('devolve null quando não há preço para a quantidade', () => {
    expect(suggestedAmount([{ dayCount: 1, amount: 15_000 }], ['TUESDAY', 'THURSDAY'])).toBeNull()
  })

  it('reconhece isenção', () => {
    expect(isExempt(0)).toBe(true)
    expect(isExempt(15_000)).toBe(false)
  })

  it('recusa valor negativo', () => {
    expect(isValidAmount(-1)).toBe(false)
    expect(isValidAmount(0)).toBe(true)
  })

  it('valida o dia de vencimento', () => {
    expect(isValidDueDay(1)).toBe(true)
    expect(isValidDueDay(31)).toBe(true)
    expect(isValidDueDay(0)).toBe(false)
    expect(isValidDueDay(32)).toBe(false)
  })
})

describe('enrollment — valor em vigor (RN-86 a RN-91)', () => {
  const march = new Date('2026-03-15T12:00:00Z')
  const april = new Date('2026-04-01T00:00:00Z')

  it('sem pendência, devolve o valor corrente', () => {
    expect(amountInForce({ monthlyAmount: 15_000 }, march)).toBe(15_000)
  })

  it('antes da vigência, devolve o valor antigo', () => {
    // O cenário exato da decisão: alteração no dia 15 de março não muda março.
    const state = {
      monthlyAmount: 15_000,
      nextAmount: 25_000,
      nextAmountEffectiveFrom: april,
    }
    expect(amountInForce(state, march)).toBe(15_000)
  })

  it('a partir da vigência, devolve o valor novo', () => {
    const state = {
      monthlyAmount: 15_000,
      nextAmount: 25_000,
      nextAmountEffectiveFrom: april,
    }
    expect(amountInForce(state, april)).toBe(25_000)
    expect(amountInForce(state, new Date('2026-05-10T12:00:00Z'))).toBe(25_000)
  })

  it('calcula a vigência como o primeiro dia do mês seguinte', () => {
    const effective = nextEffectiveDate(march)
    expect(effective.getDate()).toBe(1)
    expect(effective.getMonth()).toBe(3) // abril
  })

  it('a virada do ano funciona', () => {
    const effective = nextEffectiveDate(new Date('2026-12-20T12:00:00Z'))
    expect(effective.getDate()).toBe(1)
    expect(effective.getMonth()).toBe(0)
    expect(effective.getFullYear()).toBe(2027)
  })

  it('indica pendência antes da vigência', () => {
    // Alimenta o aviso "o novo valor passa a valer em 1º de abril" (RN-91).
    const state = {
      monthlyAmount: 15_000,
      nextAmount: 25_000,
      nextAmountEffectiveFrom: april,
    }
    expect(hasPendingAmount(state, march)).toBe(true)
    expect(hasPendingAmount(state, april)).toBe(false)
  })
})

describe('enrollment — ciclo de vida', () => {
  const started = new Date('2026-03-01T00:00:00Z')

  it('encerramento não pode ser anterior ao início', () => {
    expect(canEndOn(started, new Date('2026-02-01T00:00:00Z'))).toBe(false)
    expect(canEndOn(started, started)).toBe(true)
  })

  it('matrícula com início futuro ainda não vigora', () => {
    // RN-99: o dono cadastra hoje um aluno que começa mês que vem.
    const enrollment = { active: true, startedAt: new Date('2026-05-01T00:00:00Z') }
    expect(isInForceOn(enrollment, new Date('2026-04-15T12:00:00Z'))).toBe(false)
    expect(isInForceOn(enrollment, new Date('2026-05-02T12:00:00Z'))).toBe(true)
  })

  it('matrícula encerrada não vigora depois da data de encerramento', () => {
    const enrollment = {
      active: true,
      startedAt: started,
      endedAt: new Date('2026-06-20T00:00:00Z'),
    }
    expect(isInForceOn(enrollment, new Date('2026-06-10T12:00:00Z'))).toBe(true)
    expect(isInForceOn(enrollment, new Date('2026-07-01T12:00:00Z'))).toBe(false)
  })

  it('matrícula inativa nunca vigora', () => {
    expect(isInForceOn({ active: false, startedAt: started }, new Date('2026-04-01T12:00:00Z'))).toBe(
      false,
    )
  })
})

describe('enrollment — conflito de horário (RN-83)', () => {
  const existing = [
    {
      classId: 'c1',
      className: 'Competição',
      schedule: '19h às 20h30',
      days: ['TUESDAY', 'THURSDAY'] as Weekday[],
    },
  ]

  it('detecta conflito no mesmo dia e horário', () => {
    const conflicts = findScheduleConflicts(['TUESDAY'], '19h às 20h30', existing)
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0]?.className).toBe('Competição')
  })

  it('não acusa conflito em horário diferente', () => {
    expect(findScheduleConflicts(['TUESDAY'], '08h às 09h30', existing)).toEqual([])
  })

  it('não acusa conflito em dia diferente', () => {
    expect(findScheduleConflicts(['MONDAY'], '19h às 20h30', existing)).toEqual([])
  })

  it('devolve os conflitos para avisar, não impede nada', () => {
    // A função não bloqueia — devolve informação. A decisão é do dono, que
    // sabe coisas que o sistema não sabe: treino extra, reposição, quadra
    // diferente.
    const conflicts = findScheduleConflicts(['TUESDAY'], '19h às 20h30', existing)
    expect(Array.isArray(conflicts)).toBe(true)
  })
})

describe('enrollment — propriedades (PBT-03)', () => {
  it('os dias da matrícula são sempre subconjunto dos da turma', () => {
    fc.assert(
      fc.property(classWithPrices(), fc.nat(), ({ days }, seed) => {
        // Escolhe um subconjunto não vazio dos dias da turma.
        const size = (seed % days.length) + 1
        const chosen = days.slice(0, size)

        expect(daysBelongToClass(chosen, days)).toBe(true)
      }),
    )
  })

  it('qualquer dia fora dos dias da turma invalida o conjunto', () => {
    fc.assert(
      fc.property(classWithPrices(), weekday(), ({ days }, extra) => {
        if (days.includes(extra)) return
        expect(daysBelongToClass([...days, extra], days)).toBe(false)
      }),
    )
  })

  it('trainsOnDay reflete exatamente os dias da matrícula', () => {
    // Formulação da regra central: aparece no dia se e somente se o dia está
    // na matrícula.
    fc.assert(
      fc.property(classWithPrices(), weekday(), ({ days }, day) => {
        expect(trainsOnDay(days, day)).toBe(days.includes(day))
      }),
    )
  })

  it('amountInForce nunca devolve valor negativo', () => {
    fc.assert(
      fc.property(amountStateWithReference(), ({ state, reference }) => {
        expect(amountInForce(state, reference)).toBeGreaterThanOrEqual(0)
      }),
    )
  })

  it('amountInForce respeita a posição em relação à vigência', () => {
    // ⚠️ Cobre deliberadamente o ponto exato da virada — que é onde a função
    // quebraria se a comparação fosse estrita em vez de inclusiva.
    fc.assert(
      fc.property(amountStateWithReference(), ({ state, reference, position }) => {
        const result = amountInForce(state, reference)

        switch (position) {
          case 'none':
          case 'before':
            expect(result).toBe(state.monthlyAmount)
            break
          case 'exact':
          case 'after':
            expect(result).toBe(state.nextAmount)
            break
        }
      }),
    )
  })

  it('sem valor pendente, o resultado é sempre o valor corrente', () => {
    fc.assert(
      fc.property(amountStateWithReference(), ({ state, reference }) => {
        if (state.nextAmountEffectiveFrom !== null) return
        expect(amountInForce(state, reference)).toBe(state.monthlyAmount)
      }),
    )
  })

  it('hasPendingAmount e amountInForce são coerentes entre si', () => {
    fc.assert(
      fc.property(amountStateWithReference(), ({ state, reference }) => {
        if (hasPendingAmount(state, reference)) {
          // Há pendência: o valor em vigor ainda é o corrente.
          expect(amountInForce(state, reference)).toBe(state.monthlyAmount)
        }
      }),
    )
  })

  it('a vigência calculada é sempre o primeiro dia de um mês', () => {
    fc.assert(
      fc.property(
        fc.date({
          min: new Date('2025-01-01T00:00:00Z'),
          max: new Date('2030-12-31T23:59:59Z'),
          noInvalidDate: true,
        }),
        (changedAt) => {
          expect(nextEffectiveDate(changedAt).getDate()).toBe(1)
        },
      ),
    )
  })

  it('a vigência é sempre posterior à data da alteração', () => {
    fc.assert(
      fc.property(
        fc.date({
          min: new Date('2025-01-01T00:00:00Z'),
          max: new Date('2030-12-31T23:59:59Z'),
          noInvalidDate: true,
        }),
        (changedAt) => {
          expect(nextEffectiveDate(changedAt).getTime()).toBeGreaterThan(changedAt.getTime())
        },
      ),
    )
  })
})
