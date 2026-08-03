import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import { evaluateFindings } from './alerts'

/**
 * Limiares de alerta — SECURITY-14.
 *
 * `evaluateFindings` foi separada da consulta ao banco justamente para que os
 * limiares sejam verificáveis sem infraestrutura. Um alerta que dispara cedo
 * demais vira ruído; tarde demais, não protege.
 */

const quiet = {
  failuresTotal: 0,
  maxFailuresForSingleEmail: 0,
  accessDenied: 0,
  rateLimited: 0,
} as const

describe('evaluateFindings', () => {
  it('não acusa nada numa janela tranquila', () => {
    expect(evaluateFindings(quiet)).toEqual([])
  })

  it('não acusa por falhas isoladas de digitação', () => {
    // Errar a senha algumas vezes é comportamento normal de gente. Alertar
    // aqui treinaria o destinatário a ignorar os alertas.
    expect(evaluateFindings({ ...quiet, failuresTotal: 5, maxFailuresForSingleEmail: 3 })).toEqual(
      [],
    )
  })

  it('acusa concentração de falhas numa única conta', () => {
    const findings = evaluateFindings({ ...quiet, maxFailuresForSingleEmail: 10 })
    expect(findings.map((f) => f.kind)).toContain('FAILURES_PER_EMAIL')
  })

  it('acusa volume alto de falhas distribuídas', () => {
    // É o ataque que o limite por conta não pega: muitos e-mails, uma
    // tentativa cada.
    const findings = evaluateFindings({ ...quiet, failuresTotal: 40 })
    expect(findings.map((f) => f.kind)).toContain('FAILURES_TOTAL')
  })

  it('acusa tentativas repetidas de acesso sem permissão', () => {
    const findings = evaluateFindings({ ...quiet, accessDenied: 3 })
    expect(findings.map((f) => f.kind)).toContain('ACCESS_DENIED')
  })

  it('acusa qualquer acionamento do limite por origem', () => {
    // Uma única ocorrência já é relevante: usuário legítimo não chega a 30
    // requisições de entrada em quinze minutos.
    const findings = evaluateFindings({ ...quiet, rateLimited: 1 })
    expect(findings.map((f) => f.kind)).toContain('RATE_LIMITED')
  })

  it('acumula achados independentes', () => {
    const findings = evaluateFindings({
      failuresTotal: 50,
      maxFailuresForSingleEmail: 12,
      accessDenied: 5,
      rateLimited: 2,
    })
    expect(findings).toHaveLength(4)
  })

  it('todo achado traz descrição em linguagem compreensível', () => {
    const findings = evaluateFindings({
      failuresTotal: 50,
      maxFailuresForSingleEmail: 12,
      accessDenied: 5,
      rateLimited: 2,
    })
    for (const finding of findings) {
      expect(finding.detail.length).toBeGreaterThan(20)
      expect(finding.count).toBeGreaterThan(0)
    }
  })

  it('nenhum achado carrega dado pessoal', () => {
    // ⚠️ O alerta vai por e-mail. Um alerta que vaza dado pessoal seria o
    // oposto do que ele existe para proteger (SECURITY-03).
    const findings = evaluateFindings({
      failuresTotal: 50,
      maxFailuresForSingleEmail: 12,
      accessDenied: 5,
      rateLimited: 2,
    })
    const serialized = JSON.stringify(findings)
    expect(serialized).not.toMatch(/@/)
    expect(serialized).not.toMatch(/\d{11}/)
  })
})

describe('evaluateFindings — propriedades (PBT-03)', () => {
  it('contagens abaixo de todos os limiares nunca produzem achado', () => {
    fc.assert(
      fc.property(
        fc.record({
          failuresTotal: fc.integer({ min: 0, max: 39 }),
          maxFailuresForSingleEmail: fc.integer({ min: 0, max: 9 }),
          accessDenied: fc.integer({ min: 0, max: 2 }),
          rateLimited: fc.constant(0),
        }),
        (counts) => {
          expect(evaluateFindings(counts)).toEqual([])
        },
      ),
    )
  })

  it('a quantidade de achados nunca passa de quatro', () => {
    fc.assert(
      fc.property(
        fc.record({
          failuresTotal: fc.nat({ max: 5000 }),
          maxFailuresForSingleEmail: fc.nat({ max: 5000 }),
          accessDenied: fc.nat({ max: 5000 }),
          rateLimited: fc.nat({ max: 5000 }),
        }),
        (counts) => {
          expect(evaluateFindings(counts).length).toBeLessThanOrEqual(4)
        },
      ),
    )
  })

  it('é monotônica: contagens maiores nunca produzem menos achados', () => {
    fc.assert(
      fc.property(
        fc.record({
          failuresTotal: fc.nat({ max: 200 }),
          maxFailuresForSingleEmail: fc.nat({ max: 60 }),
          accessDenied: fc.nat({ max: 30 }),
          rateLimited: fc.nat({ max: 10 }),
        }),
        (counts) => {
          const more = {
            failuresTotal: counts.failuresTotal + 100,
            maxFailuresForSingleEmail: counts.maxFailuresForSingleEmail + 100,
            accessDenied: counts.accessDenied + 100,
            rateLimited: counts.rateLimited + 100,
          }
          expect(evaluateFindings(more).length).toBeGreaterThanOrEqual(
            evaluateFindings(counts).length,
          )
        },
      ),
    )
  })

  it('nenhuma contagem produz achado com contagem zero', () => {
    fc.assert(
      fc.property(
        fc.record({
          failuresTotal: fc.nat({ max: 500 }),
          maxFailuresForSingleEmail: fc.nat({ max: 500 }),
          accessDenied: fc.nat({ max: 500 }),
          rateLimited: fc.nat({ max: 500 }),
        }),
        (counts) => {
          for (const finding of evaluateFindings(counts)) {
            expect(finding.count).toBeGreaterThan(0)
          }
        },
      ),
    )
  })
})
