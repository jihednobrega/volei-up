import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import {
  MAX_ATTEMPTS_PER_ORIGIN,
  MAX_DELAY_MS,
  THROTTLE_WINDOW_MINUTES,
  isOriginRateLimited,
  progressiveDelayMs,
  throttleWindowStart,
} from './throttle'
import { failureCount, realisticDate } from './generators'

describe('throttle — exemplos', () => {
  it('não atrasa as duas primeiras falhas', () => {
    // Errar a senha uma ou duas vezes é comportamento normal de gente,
    // não de ataque.
    expect(progressiveDelayMs(0)).toBe(0)
    expect(progressiveDelayMs(1)).toBe(0)
    expect(progressiveDelayMs(2)).toBe(0)
  })

  it('cresce progressivamente a partir da terceira falha', () => {
    expect(progressiveDelayMs(3)).toBe(2_000)
    expect(progressiveDelayMs(4)).toBe(4_000)
    expect(progressiveDelayMs(5)).toBe(8_000)
    expect(progressiveDelayMs(6)).toBe(16_000)
  })

  it('respeita o teto de 30 segundos', () => {
    // O teto existe para que a regra continue sendo atraso, e não bloqueio
    // disfarçado — o que reintroduziria o vetor de negação de serviço que a
    // decisão Q4=A justamente evitou.
    expect(progressiveDelayMs(7)).toBe(MAX_DELAY_MS)
    expect(progressiveDelayMs(50)).toBe(MAX_DELAY_MS)
    expect(progressiveDelayMs(10_000)).toBe(MAX_DELAY_MS)
  })

  it('limita requisições por origem', () => {
    expect(isOriginRateLimited(MAX_ATTEMPTS_PER_ORIGIN - 1)).toBe(false)
    expect(isOriginRateLimited(MAX_ATTEMPTS_PER_ORIGIN)).toBe(true)
    expect(isOriginRateLimited(MAX_ATTEMPTS_PER_ORIGIN + 100)).toBe(true)
  })

  it('calcula o início da janela de avaliação', () => {
    const reference = new Date('2026-07-31T12:00:00Z')
    const start = throttleWindowStart(reference)
    expect(reference.getTime() - start.getTime()).toBe(THROTTLE_WINDOW_MINUTES * 60_000)
  })
})

describe('throttle — propriedades (PBT-03)', () => {
  it('o atraso nunca ultrapassa o teto', () => {
    // É esta propriedade que garante que o mecanismo nunca vira bloqueio:
    // um usuário legítimo sempre consegue entrar, bastando aguardar (RN-14).
    fc.assert(
      fc.property(failureCount(), (failures) => {
        expect(progressiveDelayMs(failures)).toBeLessThanOrEqual(MAX_DELAY_MS)
      }),
    )
  })

  it('o atraso nunca é negativo', () => {
    fc.assert(
      fc.property(failureCount(), (failures) => {
        expect(progressiveDelayMs(failures)).toBeGreaterThanOrEqual(0)
      }),
    )
  })

  it('o atraso é monotônico: mais falhas nunca reduzem a espera', () => {
    fc.assert(
      fc.property(failureCount(), (failures) => {
        expect(progressiveDelayMs(failures + 1)).toBeGreaterThanOrEqual(
          progressiveDelayMs(failures),
        )
      }),
    )
  })

  it('abaixo de três falhas não há atraso algum', () => {
    fc.assert(
      fc.property(fc.integer({ min: -5, max: 2 }), (failures) => {
        expect(progressiveDelayMs(failures)).toBe(0)
      }),
    )
  })

  it('o limite por origem é monotônico', () => {
    fc.assert(
      fc.property(fc.nat({ max: 200 }), (attempts) => {
        if (isOriginRateLimited(attempts)) {
          expect(isOriginRateLimited(attempts + 1)).toBe(true)
        }
      }),
    )
  })

  it('a janela sempre começa antes da referência', () => {
    fc.assert(
      fc.property(realisticDate(), (reference) => {
        expect(throttleWindowStart(reference).getTime()).toBeLessThan(reference.getTime())
      }),
    )
  })
})
