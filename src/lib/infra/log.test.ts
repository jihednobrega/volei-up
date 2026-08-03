import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import { filterMeta } from './log'

/**
 * Filtro do registrador — SECURITY-03, LC-04.
 *
 * O registro é um dos lugares onde dado sensível mais vaza por descuido:
 * alguém passa o objeto inteiro ao registrador e ninguém percebe até o dia
 * em que alguém lê o log.
 *
 * O filtro é por **lista de permissão**, não de exclusão. Um campo novo
 * acrescentado a uma entidade nasce fora do registro.
 */

const SENSITIVE_FIELDS = [
  'password',
  'passwordHash',
  'mfaSecret',
  'cpf',
  'guardianCpf',
  'phone',
  'guardianPhone',
  'email',
  'name',
  'token',
  'authorization',
  'cookie',
] as const

/** Objeto que alguém passaria por engano: entidade inteira do banco. */
const contaminatedMeta = (): fc.Arbitrary<Record<string, unknown>> =>
  fc.record(
    {
      userId: fc.uuid(),
      branchId: fc.uuid(),
      statusCode: fc.integer({ min: 200, max: 599 }),
      password: fc.string({ minLength: 8, maxLength: 30 }),
      passwordHash: fc.string({ minLength: 40, maxLength: 60 }),
      mfaSecret: fc.string({ minLength: 16, maxLength: 32 }),
      cpf: fc.stringMatching(/^\d{11}$/),
      guardianCpf: fc.stringMatching(/^\d{11}$/),
      phone: fc.stringMatching(/^\d{11}$/),
      guardianPhone: fc.stringMatching(/^\d{11}$/),
      email: fc.emailAddress(),
      name: fc.string({ minLength: 1, maxLength: 40 }),
      token: fc.string({ minLength: 20, maxLength: 40 }),
      authorization: fc.string({ minLength: 20, maxLength: 40 }),
      cookie: fc.string({ minLength: 20, maxLength: 60 }),
    },
    { requiredKeys: [] },
  )

describe('filterMeta — exemplos', () => {
  it('mantém apenas os campos permitidos', () => {
    expect(
      filterMeta({ userId: 'u1', statusCode: 500, cpf: '12345678901' }),
    ).toEqual({ userId: 'u1', statusCode: 500 })
  })

  it('descarta o campo, em vez de redigi-lo', () => {
    // Gravar `cpf: "[REDIGIDO]"` já revelaria que aquela pessoa tem CPF
    // naquele contexto. A ausência não revela nada.
    const result = filterMeta({ cpf: '12345678901' })
    expect(result).toEqual({})
    expect(JSON.stringify(result)).not.toContain('REDIGIDO')
  })

  it('descarta e-mail e nome', () => {
    // Nem nome nem e-mail constam da lista de permissão: são dado pessoal.
    expect(filterMeta({ email: 'a@b.com', name: 'Maria', userId: 'u1' })).toEqual({
      userId: 'u1',
    })
  })

  it('devolve objeto vazio para metadados ausentes', () => {
    expect(filterMeta(undefined)).toEqual({})
  })
})

describe('filterMeta — propriedades (PBT-03)', () => {
  it('nenhum campo sensível atravessa o filtro, para qualquer entrada', () => {
    fc.assert(
      fc.property(contaminatedMeta(), (meta) => {
        const keys = Object.keys(filterMeta(meta))
        for (const sensitive of SENSITIVE_FIELDS) {
          expect(keys).not.toContain(sensitive)
        }
      }),
    )
  })

  it('nenhum valor sensível aparece na serialização final', () => {
    // Verifica o resultado observável, não apenas as chaves — um campo
    // permitido que carregasse o valor sensível por engano seria pego aqui.
    fc.assert(
      fc.property(contaminatedMeta(), (meta) => {
        const serialized = JSON.stringify(filterMeta(meta))
        for (const sensitive of SENSITIVE_FIELDS) {
          const value = meta[sensitive]
          if (typeof value === 'string' && value.length >= 8) {
            expect(serialized).not.toContain(value)
          }
        }
      }),
    )
  })

  it('é idempotente', () => {
    fc.assert(
      fc.property(contaminatedMeta(), (meta) => {
        const once = filterMeta(meta)
        expect(filterMeta(once)).toEqual(once)
      }),
    )
  })

  it('nunca inventa campo ausente da origem', () => {
    fc.assert(
      fc.property(contaminatedMeta(), (meta) => {
        for (const key of Object.keys(filterMeta(meta))) {
          expect(Object.hasOwn(meta, key)).toBe(true)
        }
      }),
    )
  })
})
