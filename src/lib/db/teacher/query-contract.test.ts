import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Weekday } from '@prisma/client'

/**
 * =============================================================================
 * CONTRATO DA CONSULTA DO PROFESSOR — INV-06, NFR-37
 * =============================================================================
 *
 * Estes testes verificam **o que é enviado ao banco**, não o que volta dele.
 *
 * Por que isso importa: um teste sobre o resultado só pegaria o vazamento se
 * o banco existisse e tivesse dados. Interceptando a consulta, a violação é
 * detectada no momento em que alguém acrescenta um campo ao `select` — sem
 * infraestrutura, no portão de integração contínua.
 *
 * É o teste que impede a erosão da allow list ao longo das unidades.
 * =============================================================================
 */

const findManyStudent = vi.fn().mockResolvedValue([])
const findManyClass = vi.fn().mockResolvedValue([])
const countClass = vi.fn().mockResolvedValue(0)

vi.mock('../client', () => ({
  prisma: {
    student: { findMany: findManyStudent },
    class: { findMany: findManyClass, count: countClass },
    userBranch: { findMany: vi.fn().mockResolvedValue([]) },
  },
}))

const {
  findStudentsInClassOnDay,
  findTeacherClassesOnDay,
  teacherOwnsClass,
  TEACHER_STUDENT_FIELDS,
  TEACHER_CLASS_FIELDS,
  FORBIDDEN_TEACHER_FIELDS,
} = await import('./index')

const TEACHER_ID = 'teacher-1'
const BRANCH_ID = 'branch-1'
const CLASS_ID = 'class-1'
const THURSDAY: Weekday = 'THURSDAY'
const REFERENCE = new Date('2026-07-31T12:00:00Z')

/** Extrai as chaves de um objeto `select` do Prisma. */
function selectedFields(call: unknown): string[] {
  const args = call as { select?: Record<string, unknown> }
  return Object.keys(args.select ?? {})
}

beforeEach(() => {
  findManyStudent.mockClear()
  findManyClass.mockClear()
  countClass.mockClear()
})

describe('findStudentsInClassOnDay — projeção', () => {
  it('seleciona exatamente os campos permitidos', async () => {
    await findStudentsInClassOnDay(TEACHER_ID, BRANCH_ID, CLASS_ID, THURSDAY, REFERENCE)

    const fields = selectedFields(findManyStudent.mock.calls[0]?.[0])
    expect(fields.sort()).toEqual([...TEACHER_STUDENT_FIELDS].sort())
  })

  it('nenhum campo proibido consta da projeção', async () => {
    await findStudentsInClassOnDay(TEACHER_ID, BRANCH_ID, CLASS_ID, THURSDAY, REFERENCE)

    const fields = selectedFields(findManyStudent.mock.calls[0]?.[0])
    for (const forbidden of FORBIDDEN_TEACHER_FIELDS) {
      expect(fields).not.toContain(forbidden)
    }
  })

  it('não usa include, que arrastaria a entidade inteira', async () => {
    // `include` traz todos os campos escalares por padrão. Um `include`
    // acidental aqui vazaria CPF e telefone sem que ninguém percebesse.
    await findStudentsInClassOnDay(TEACHER_ID, BRANCH_ID, CLASS_ID, THURSDAY, REFERENCE)

    const args = findManyStudent.mock.calls[0]?.[0] as Record<string, unknown>
    expect(args).not.toHaveProperty('include')
  })
})

describe('findStudentsInClassOnDay — autorização na consulta', () => {
  it('filtra pelo professor dentro do where', async () => {
    // ⚠️ A autorização é parte da consulta, não verificação anterior.
    await findStudentsInClassOnDay(TEACHER_ID, BRANCH_ID, CLASS_ID, THURSDAY, REFERENCE)

    const args = findManyStudent.mock.calls[0]?.[0] as { where: unknown }
    expect(JSON.stringify(args.where)).toContain(TEACHER_ID)
  })

  it('filtra pela filial', async () => {
    await findStudentsInClassOnDay(TEACHER_ID, BRANCH_ID, CLASS_ID, THURSDAY, REFERENCE)

    const args = findManyStudent.mock.calls[0]?.[0] as { where: unknown }
    expect(JSON.stringify(args.where)).toContain(BRANCH_ID)
  })

  it('filtra pelo dia da semana — INV-01', async () => {
    await findStudentsInClassOnDay(TEACHER_ID, BRANCH_ID, CLASS_ID, THURSDAY, REFERENCE)

    const args = findManyStudent.mock.calls[0]?.[0] as { where: unknown }
    const serialized = JSON.stringify(args.where)

    expect(serialized).toContain(THURSDAY)
    expect(serialized).toContain('days')
  })

  it('exclui aluno inativo e matrícula encerrada', async () => {
    await findStudentsInClassOnDay(TEACHER_ID, BRANCH_ID, CLASS_ID, THURSDAY, REFERENCE)

    const args = findManyStudent.mock.calls[0]?.[0] as { where: Record<string, unknown> }
    expect(args.where['active']).toBe(true)
    expect(JSON.stringify(args.where)).toContain('"active":true')
  })

  it('exclui matrícula com início futuro — RN-99', async () => {
    await findStudentsInClassOnDay(TEACHER_ID, BRANCH_ID, CLASS_ID, THURSDAY, REFERENCE)

    const args = findManyStudent.mock.calls[0]?.[0] as { where: unknown }
    expect(JSON.stringify(args.where)).toContain('startedAt')
  })

  it('executa uma única consulta, sem N+1', async () => {
    // Buscar matrículas e depois os alunos, um a um, produziria dezenas de
    // idas ao banco — inaceitável numa tela aberta na quadra (NFR-07).
    await findStudentsInClassOnDay(TEACHER_ID, BRANCH_ID, CLASS_ID, THURSDAY, REFERENCE)
    expect(findManyStudent).toHaveBeenCalledTimes(1)
  })
})

describe('findTeacherClassesOnDay — projeção e autorização', () => {
  it('seleciona exatamente os campos permitidos de turma', async () => {
    await findTeacherClassesOnDay(TEACHER_ID, BRANCH_ID, THURSDAY)

    const fields = selectedFields(findManyClass.mock.calls[0]?.[0])
    expect(fields.sort()).toEqual([...TEACHER_CLASS_FIELDS].sort())
  })

  it('nenhum campo proibido consta da projeção de turma', async () => {
    await findTeacherClassesOnDay(TEACHER_ID, BRANCH_ID, THURSDAY)

    const fields = selectedFields(findManyClass.mock.calls[0]?.[0])
    for (const forbidden of FORBIDDEN_TEACHER_FIELDS) {
      expect(fields).not.toContain(forbidden)
    }
  })

  it('filtra pelo professor e pela filial', async () => {
    await findTeacherClassesOnDay(TEACHER_ID, BRANCH_ID, THURSDAY)

    const args = findManyClass.mock.calls[0]?.[0] as { where: Record<string, unknown> }
    expect(args.where['teacherId']).toBe(TEACHER_ID)
    expect(args.where['branchId']).toBe(BRANCH_ID)
  })
})

describe('teacherOwnsClass', () => {
  it('verifica professor, filial e turma juntos', async () => {
    // Sem essa verificação, o professor acessando turma alheia por
    // identificador direto receberia lista vazia — que pareceria "turma sem
    // alunos" e o confundiria, em vez de negar o acesso (RN-97).
    await teacherOwnsClass(TEACHER_ID, BRANCH_ID, CLASS_ID)

    const args = countClass.mock.calls[0]?.[0] as { where: Record<string, unknown> }
    expect(args.where['id']).toBe(CLASS_ID)
    expect(args.where['teacherId']).toBe(TEACHER_ID)
    expect(args.where['branchId']).toBe(BRANCH_ID)
  })
})
