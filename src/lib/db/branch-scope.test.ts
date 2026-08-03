import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { BranchScope } from '../domain/branch'

/**
 * =============================================================================
 * ESCOPO DE FILIAL NAS CONSULTAS — INV-08, NFR-38
 * =============================================================================
 *
 * Verifica que **toda consulta operacional filtra por filial**, inspecionando
 * o que é enviado ao banco.
 *
 * A alternativa — testar o resultado — exigiria banco com dados de duas
 * filiais. Interceptando a consulta, a violação aparece no momento em que
 * alguém escreve um `where` sem o filtro, no portão de integração contínua.
 * =============================================================================
 */

const studentFindMany = vi.fn().mockResolvedValue([])
const studentFindFirst = vi.fn().mockResolvedValue(null)
const classFindMany = vi.fn().mockResolvedValue([])
const classFindFirst = vi.fn().mockResolvedValue(null)
const enrollmentFindMany = vi.fn().mockResolvedValue([])
const enrollmentFindFirst = vi.fn().mockResolvedValue(null)
const enrollmentCount = vi.fn().mockResolvedValue(0)

vi.mock('./client', () => ({
  prisma: {
    student: { findMany: studentFindMany, findFirst: studentFindFirst },
    class: { findMany: classFindMany, findFirst: classFindFirst },
    enrollment: {
      findMany: enrollmentFindMany,
      findFirst: enrollmentFindFirst,
      count: enrollmentCount,
    },
  },
}))

const { findStudents, findStudentById, searchStudentsByName } = await import('./students')
const { findClasses, findClassById } = await import('./classes')
const { findEnrollmentsOfClass, findEnrollmentById } = await import('./enrollments')

/**
 * Escopo de teste. Construído por asserção porque `BranchScope` não tem
 * construtor público — o que é exatamente a garantia do INV-08.
 */
const scope = {
  allowed: ['branch-a', 'branch-b'],
  active: 'branch-a',
  __brand: 'BranchScope',
} as BranchScope

function whereOf(call: unknown): string {
  const args = call as { where?: unknown }
  return JSON.stringify(args.where ?? {})
}

beforeEach(() => {
  for (const mock of [
    studentFindMany,
    studentFindFirst,
    classFindMany,
    classFindFirst,
    enrollmentFindMany,
    enrollmentFindFirst,
    enrollmentCount,
  ]) {
    mock.mockClear()
  }
})

describe('escopo de filial nas consultas de aluno', () => {
  it('a listagem filtra pelas filiais permitidas', async () => {
    await findStudents(scope)
    const where = whereOf(studentFindMany.mock.calls[0]?.[0])

    expect(where).toContain('branch-a')
    expect(where).toContain('branch-b')
  })

  it('a busca por nome filtra pelas filiais permitidas', async () => {
    await searchStudentsByName(scope, 'joão')
    expect(whereOf(studentFindMany.mock.calls[0]?.[0])).toContain('branchId')
  })

  it('a busca por identificador usa findFirst com filtro, não findUnique', async () => {
    // ⚠️ `findUnique` por id ignoraria o escopo: informar o identificador de
    // um aluno de outra filial devolveria o registro.
    await findStudentById(scope, 'student-x')

    expect(studentFindFirst).toHaveBeenCalledTimes(1)
    expect(whereOf(studentFindFirst.mock.calls[0]?.[0])).toContain('branchId')
  })
})

describe('escopo de filial nas consultas de turma', () => {
  it('a listagem filtra pelas filiais permitidas', async () => {
    await findClasses(scope)
    expect(whereOf(classFindMany.mock.calls[0]?.[0])).toContain('branchId')
  })

  it('a busca por identificador filtra pela filial', async () => {
    await findClassById(scope, 'class-x')
    expect(whereOf(classFindFirst.mock.calls[0]?.[0])).toContain('branchId')
  })
})

describe('escopo de filial nas consultas de matrícula', () => {
  it('a listagem por turma filtra pela filial', async () => {
    await findEnrollmentsOfClass(scope, 'class-x')
    expect(whereOf(enrollmentFindMany.mock.calls[0]?.[0])).toContain('branchId')
  })

  it('a busca por identificador filtra pela filial', async () => {
    await findEnrollmentById(scope, 'enrollment-x')
    expect(whereOf(enrollmentFindFirst.mock.calls[0]?.[0])).toContain('branchId')
  })
})

describe('escopo — propriedade estrutural', () => {
  it('nenhuma consulta operacional é executada sem filtro de filial', async () => {
    // Percorre todas as consultas de leitura desta unidade e verifica que
    // cada uma carrega `branchId` no `where`. Uma consulta nova escrita sem
    // o filtro reprova aqui.
    const queries: readonly (() => Promise<unknown>)[] = [
      () => findStudents(scope),
      () => searchStudentsByName(scope, 'x'),
      () => findStudentById(scope, 'x'),
      () => findClasses(scope),
      () => findClassById(scope, 'x'),
      () => findEnrollmentsOfClass(scope, 'x'),
      () => findEnrollmentById(scope, 'x'),
    ]

    const allMocks = [
      studentFindMany,
      studentFindFirst,
      classFindMany,
      classFindFirst,
      enrollmentFindMany,
      enrollmentFindFirst,
    ]

    for (const query of queries) {
      for (const mock of allMocks) mock.mockClear()

      await query()

      const executed = allMocks.filter((mock) => mock.mock.calls.length > 0)
      expect(executed.length).toBeGreaterThan(0)

      for (const mock of executed) {
        for (const call of mock.mock.calls) {
          expect(whereOf(call[0])).toContain('branchId')
        }
      }
    }
  })
})
