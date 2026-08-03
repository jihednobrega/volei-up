import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import type { AuditTarget } from '@prisma/client'
import { sanitizeForAudit } from './audit'

/**
 * O teste mais importante desta unidade.
 *
 * A RN-34 proíbe em termos absolutos que senha, hash, CPF, telefone ou
 * segredo de MFA apareçam em registro de auditoria — nem mesmo como valor
 * anterior. Auditoria é justamente onde dado sensível costuma vazar por
 * descuido: alguém passa o objeto inteiro para o registrador e ninguém
 * percebe até o dia em que alguém lê o log.
 *
 * Aqui isso é verificado por propriedade, sobre entidades geradas
 * arbitrariamente — não por inspeção de um punhado de exemplos.
 */

const TARGETS: readonly AuditTarget[] = [
  'USER',
  'BRANCH',
  'STUDENT',
  'CLASS',
  'ENROLLMENT',
  'PAYMENT',
  'EXPENSE',
] as const

/** Campos que nunca podem atravessar o filtro, sob nenhuma circunstância. */
const FORBIDDEN = [
  'password',
  'passwordHash',
  'mfaSecret',
  'cpf',
  'guardianCpf',
  'phone',
  'guardianPhone',
  'token',
  'secret',
] as const

/**
 * Gera entidades contaminadas: campos legítimos misturados a sensíveis.
 * É o cenário real — o objeto vem inteiro do banco e alguém o repassa.
 */
const contaminatedEntity = (): fc.Arbitrary<Record<string, unknown>> =>
  fc.record(
    {
      id: fc.uuid(),
      name: fc.string({ minLength: 1, maxLength: 40 }),
      email: fc.emailAddress(),
      active: fc.boolean(),
      amount: fc.integer({ min: 0, max: 500_000 }),
      password: fc.string({ minLength: 8, maxLength: 30 }),
      passwordHash: fc.string({ minLength: 40, maxLength: 60 }),
      mfaSecret: fc.string({ minLength: 16, maxLength: 32 }),
      cpf: fc.stringMatching(/^\d{11}$/),
      guardianCpf: fc.stringMatching(/^\d{11}$/),
      phone: fc.stringMatching(/^\d{11}$/),
      guardianPhone: fc.stringMatching(/^\d{11}$/),
      token: fc.string({ minLength: 20, maxLength: 40 }),
      secret: fc.string({ minLength: 20, maxLength: 40 }),
    },
    { requiredKeys: ['id', 'name'] },
  )

describe('sanitizeForAudit — exemplos', () => {
  it('mantém apenas os campos permitidos do alvo', () => {
    const result = sanitizeForAudit('BRANCH', {
      name: 'Unidade Centro',
      active: true,
      id: 'abc',
      secret: 'nao-deve-passar',
    })
    expect(result).toEqual({ name: 'Unidade Centro', active: true })
  })

  it('remove hash de senha de uma alteração de usuário', () => {
    const result = sanitizeForAudit('USER', {
      name: 'Maria',
      email: 'maria@escola.com.br',
      passwordHash: '$argon2id$v=19$m=65536...',
      mfaSecret: 'JBSWY3DPEHPK3PXP',
    })
    expect(result).toEqual({ name: 'Maria', email: 'maria@escola.com.br' })
  })

  it('remove CPF e telefone de uma alteração de aluno', () => {
    const result = sanitizeForAudit('STUDENT', {
      name: 'Joãozinho',
      active: true,
      guardianCpf: '12345678901',
      guardianPhone: '11987654321',
    })
    expect(result).toEqual({ name: 'Joãozinho', active: true })
  })

  it('devolve undefined quando não sobra nada', () => {
    // Evita gravar `{}` sem significado no registro.
    expect(sanitizeForAudit('BRANCH', { cpf: '12345678901' })).toBeUndefined()
  })

  it('devolve undefined para nulo e indefinido', () => {
    expect(sanitizeForAudit('USER', null)).toBeUndefined()
    expect(sanitizeForAudit('USER', undefined)).toBeUndefined()
  })

  it('preserva valores financeiros legítimos em pagamento', () => {
    // O valor do pagamento DEVE ser auditado (Q7=C). O que não pode passar
    // é dado pessoal — a regra não é "esconder números".
    const result = sanitizeForAudit('PAYMENT', {
      enrollmentId: 'e1',
      amount: 15_000,
      method: 'PIX',
      guardianCpf: '12345678901',
    })
    expect(result).toEqual({ enrollmentId: 'e1', amount: 15_000, method: 'PIX' })
  })
})

describe('sanitizeForAudit — propriedades (PBT-03)', () => {
  it('nenhum campo sensível atravessa o filtro, para qualquer alvo e entidade', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...TARGETS),
        contaminatedEntity(),
        (target, entity) => {
          const result = sanitizeForAudit(target, entity)
          if (result === undefined) return

          const keys = Object.keys(result as Record<string, unknown>)
          for (const forbidden of FORBIDDEN) {
            expect(keys).not.toContain(forbidden)
          }
        },
      ),
    )
  })

  it('o resultado nunca contém campo ausente da entidade de origem', () => {
    // Garante que o filtro não inventa dados.
    fc.assert(
      fc.property(
        fc.constantFrom(...TARGETS),
        contaminatedEntity(),
        (target, entity) => {
          const result = sanitizeForAudit(target, entity)
          if (result === undefined) return

          for (const key of Object.keys(result as Record<string, unknown>)) {
            expect(Object.hasOwn(entity, key)).toBe(true)
          }
        },
      ),
    )
  })

  it('é idempotente: filtrar duas vezes dá o mesmo resultado', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...TARGETS),
        contaminatedEntity(),
        (target, entity) => {
          const once = sanitizeForAudit(target, entity)
          if (once === undefined) return
          const twice = sanitizeForAudit(target, once as Record<string, unknown>)
          expect(twice).toEqual(once)
        },
      ),
    )
  })

  it('preserva o valor de todo campo permitido presente na origem', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...TARGETS),
        contaminatedEntity(),
        (target, entity) => {
          const result = sanitizeForAudit(target, entity) as
            | Record<string, unknown>
            | undefined
          if (result === undefined) return

          for (const [key, value] of Object.entries(result)) {
            expect(value).toEqual(entity[key])
          }
        },
      ),
    )
  })
})
