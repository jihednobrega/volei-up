import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import {
  FORBIDDEN_TEACHER_FIELDS,
  TEACHER_CLASS_FIELDS,
  TEACHER_STUDENT_FIELDS,
  findProjectionViolations,
} from './index'

/**
 * Teste de autorização — NFR-37, INV-06.
 *
 * O tipo sozinho não protege: um `select` errado no Prisma devolve campos
 * extras que o TypeScript aceita por compatibilidade estrutural. Este teste
 * verifica o contrato em tempo de execução, e continuará valendo na U2,
 * quando as consultas reais existirem — bastará passar o resultado delas
 * para `findProjectionViolations`.
 */

/** Gera um registro de aluno completo, como vem do banco. */
const fullStudentRecord = (): fc.Arbitrary<Record<string, unknown>> =>
  fc.record({
    id: fc.uuid(),
    name: fc.string({ minLength: 1, maxLength: 40 }),
    birthDate: fc.date(),
    phone: fc.stringMatching(/^\d{11}$/),
    guardianName: fc.string({ minLength: 1, maxLength: 40 }),
    guardianPhone: fc.stringMatching(/^\d{11}$/),
    guardianCpf: fc.stringMatching(/^\d{11}$/),
    monthlyAmount: fc.integer({ min: 0, max: 500_000 }),
    active: fc.boolean(),
  })

describe('contrato de projeção do professor', () => {
  it('o contrato de aluno tem exatamente identificador e nome', () => {
    expect([...TEACHER_STUDENT_FIELDS]).toEqual(['id', 'name'])
  })

  it('o contrato de turma não inclui nenhum campo financeiro', () => {
    for (const field of TEACHER_CLASS_FIELDS) {
      expect(FORBIDDEN_TEACHER_FIELDS).not.toContain(field)
    }
  })

  it('nenhum campo permitido consta da lista de proibidos', () => {
    // Impede a contradição de um campo estar nas duas listas.
    for (const field of [...TEACHER_STUDENT_FIELDS, ...TEACHER_CLASS_FIELDS]) {
      expect(FORBIDDEN_TEACHER_FIELDS).not.toContain(field)
    }
  })

  it('detecta violação quando um registro carrega campo extra', () => {
    const violations = findProjectionViolations(
      [{ id: '1', name: 'Joãozinho', guardianCpf: '12345678901' }],
      TEACHER_STUDENT_FIELDS,
    )
    expect(violations).toContain('guardianCpf')
  })

  it('não acusa violação quando o registro está conforme', () => {
    const violations = findProjectionViolations(
      [
        { id: '1', name: 'Joãozinho' },
        { id: '2', name: 'Maria' },
      ],
      TEACHER_STUDENT_FIELDS,
    )
    expect(violations).toEqual([])
  })

  it('um registro completo de aluno viola o contrato', () => {
    // Confirma que o teste realmente pega o erro que se pretende evitar:
    // devolver a entidade inteira em vez da projeção mínima.
    const violations = findProjectionViolations(
      [
        {
          id: '1',
          name: 'Joãozinho',
          guardianCpf: '12345678901',
          guardianPhone: '11987654321',
          monthlyAmount: 15_000,
        },
      ],
      TEACHER_STUDENT_FIELDS,
    )
    expect(violations).toEqual(
      expect.arrayContaining(['guardianCpf', 'guardianPhone', 'monthlyAmount']),
    )
  })
})

describe('contrato de projeção — propriedades (PBT-03)', () => {
  it('todo registro completo de aluno viola o contrato do professor', () => {
    // A propriedade que importa: não existe registro completo que passe.
    fc.assert(
      fc.property(fc.array(fullStudentRecord(), { minLength: 1, maxLength: 20 }), (records) => {
        const violations = findProjectionViolations(records, TEACHER_STUDENT_FIELDS)
        expect(violations.length).toBeGreaterThan(0)
      }),
    )
  })

  it('nenhum campo proibido sobrevive à projeção correta', () => {
    fc.assert(
      fc.property(fc.array(fullStudentRecord(), { minLength: 1, maxLength: 20 }), (records) => {
        // Simula a projeção correta: apenas os campos permitidos.
        const projected = records.map((record) => ({
          id: record['id'],
          name: record['name'],
        }))

        const violations = findProjectionViolations(projected, TEACHER_STUDENT_FIELDS)
        expect(violations).toEqual([])

        for (const item of projected) {
          for (const forbidden of FORBIDDEN_TEACHER_FIELDS) {
            expect(Object.hasOwn(item, forbidden)).toBe(false)
          }
        }
      }),
    )
  })

  it('a lista vazia nunca viola o contrato', () => {
    // É o que a U1 devolve, já que turmas só existem na U2.
    expect(findProjectionViolations([], TEACHER_STUDENT_FIELDS)).toEqual([])
    expect(findProjectionViolations([], TEACHER_CLASS_FIELDS)).toEqual([])
  })
})
