/**
 * =============================================================================
 * MÓDULO RESTRITO DO PROFESSOR — INV-06
 * =============================================================================
 *
 * Estas são as **únicas** consultas alcançáveis pelo papel `TEACHER`.
 * Nenhuma consulta fora deste diretório é acessível a ele.
 *
 * ---------------------------------------------------------------------------
 * REGRAS DESTE MÓDULO — leia antes de acrescentar qualquer função
 * ---------------------------------------------------------------------------
 *
 * 1. Toda função recebe `teacherId` como PRIMEIRO parâmetro e filtra por ele
 *    dentro da própria consulta. A autorização é parte da consulta, não uma
 *    verificação anterior que se possa esquecer.
 *
 * 2. Toda projeção é FIXA e MÍNIMA, declarada explicitamente. Nunca
 *    `findMany` sem `select`. Nunca `include` que arraste entidade inteira.
 *
 * 3. Os tipos de retorno abaixo são o contrato. Um campo novo acrescentado a
 *    `Student` ou a `Class` **não** aparece aqui sem alteração deliberada
 *    deste arquivo — que é exatamente a barreira pretendida.
 *
 * ---------------------------------------------------------------------------
 * POR QUE ASSIM
 * ---------------------------------------------------------------------------
 *
 * O cliente formulou a exigência nestes termos:
 *
 *   "Os profs não podem ter acesso aos valores nem telefones dos alunos.
 *    Só o nome e a turma que o aluno está. Até por causa da LGPD e tal né.
 *    Meus professores são boas pessoas, mas não dá pra arriscar, depois
 *    vaza e eu me lasco."
 *
 * A alternativa — buscar tudo e remover campos depois — falha no dia em que
 * alguém escreve uma consulta nova e esquece o filtro. Aqui, o dado protegido
 * **nunca sai do banco**. É a diferença entre proibir o erro e
 * impossibilitá-lo.
 * =============================================================================
 */

import type { Weekday } from '@prisma/client'
import { prisma } from '../client'

/** Contrato de aluno para o professor. Apenas identificador e nome. */
export interface TeacherStudentView {
  readonly id: string
  readonly name: string
}

/** Contrato de turma para o professor. Sem dado financeiro. */
export interface TeacherClassView {
  readonly id: string
  readonly name: string
  readonly schedule: string
}

/** Mesmo contrato, acrescido dos dias da semana — usado fora do filtro "hoje". */
export interface TeacherClassWithDaysView extends TeacherClassView {
  readonly days: readonly Weekday[]
}

/**
 * Campos permitidos, em tempo de execução.
 *
 * O tipo sozinho não protege: `select` errado no Prisma devolve campos extras
 * que o TypeScript aceita por estrutura. Esta constante torna o contrato
 * **verificável por teste** (NFR-37), inclusive na U2, quando as consultas
 * reais existirem.
 */
export const TEACHER_STUDENT_FIELDS = ['id', 'name'] as const
export const TEACHER_CLASS_FIELDS = ['id', 'name', 'schedule'] as const
export const TEACHER_CLASS_WITH_DAYS_FIELDS = ['id', 'name', 'schedule', 'days'] as const

/**
 * Campos que jamais podem atravessar este módulo, para nenhum papel.
 *
 * Exigência literal do cliente. Usada pelo teste de autorização que falha o
 * build se algum deles aparecer numa resposta destinada ao professor.
 */
export const FORBIDDEN_TEACHER_FIELDS = [
  'cpf',
  'phone',
  'birthDate',
  'guardianName',
  'guardianPhone',
  'guardianCpf',
  'monthlyAmount',
  'amount',
  'dueDay',
  'passwordHash',
  'mfaSecret',
  'email',
] as const

/**
 * Verifica que um conjunto de registros respeita a allow list.
 *
 * Devolve os campos violadores, ou lista vazia quando conforme. Aplicada
 * pelos testes e disponível para uso defensivo em desenvolvimento.
 */
export function findProjectionViolations(
  records: readonly Record<string, unknown>[],
  allowedFields: readonly string[],
): string[] {
  const violations = new Set<string>()
  for (const record of records) {
    for (const key of Object.keys(record)) {
      if (!allowedFields.includes(key)) violations.add(key)
    }
  }
  return [...violations]
}

/**
 * Filiais do professor.
 *
 * Única consulta do módulo implementada na U1 — as demais dependem de turmas
 * e matrículas, que a U2 cria.
 */
export async function findTeacherBranches(
  teacherId: string,
): Promise<readonly { id: string; name: string }[]> {
  const links = await prisma.userBranch.findMany({
    where: { userId: teacherId, branch: { active: true } },
    orderBy: { branch: { name: 'asc' } },
    select: { branch: { select: { id: true, name: true } } },
  })
  return links.map((link) => link.branch)
}

/**
 * Turmas do professor com aula no dia informado — US-19.
 *
 * O filtro por `teacherId` é parte da consulta. Não existe forma de chamá-la
 * sem ele: a assinatura o exige em primeiro lugar.
 */
export async function findTeacherClassesOnDay(
  teacherId: string,
  branchId: string,
  weekday: Weekday,
): Promise<readonly TeacherClassView[]> {
  return prisma.class.findMany({
    where: {
      teacherId,
      branchId,
      active: true,
      days: { some: { weekday } },
    },
    orderBy: { schedule: 'asc' },
    // Projeção fixa. Nenhum campo além destes três.
    select: { id: true, name: true, schedule: true },
  })
}

/**
 * Todas as turmas ativas do professor, com os dias que cada uma treina.
 *
 * "Turmas de hoje" (`findTeacherClassesOnDay`) continua sendo a tela de
 * entrada — é o fluxo de três toques que o professor usa na quadra. Esta
 * consulta alimenta uma segunda lista, abaixo dela, para quando ele quer ver
 * o conjunto inteiro das turmas em que dá aula, não só as de hoje.
 */
export async function findAllTeacherClasses(
  teacherId: string,
  branchId: string,
): Promise<readonly TeacherClassWithDaysView[]> {
  const rows = await prisma.class.findMany({
    where: { teacherId, branchId, active: true },
    orderBy: { name: 'asc' },
    // Projeção fixa: os três campos de sempre, mais os dias da semana.
    select: {
      id: true,
      name: true,
      schedule: true,
      days: { select: { weekday: true } },
    },
  })

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    schedule: row.schedule,
    days: row.days.map((day) => day.weekday),
  }))
}

/**
 * Uma turma do professor, com os dias que ela treina — para a tela em que
 * ele escolhe o dia antes de ver a chamada.
 *
 * `null` cobre dois casos ao mesmo tempo, de propósito: turma inexistente e
 * turma de outro professor. A página decide o que fazer com isso (RN-97) —
 * esta consulta só nunca devolve dado de turma alheia.
 */
export async function findTeacherClassById(
  teacherId: string,
  branchId: string,
  classId: string,
): Promise<TeacherClassWithDaysView | null> {
  const row = await prisma.class.findFirst({
    where: { id: classId, teacherId, branchId, active: true },
    select: {
      id: true,
      name: true,
      schedule: true,
      days: { select: { weekday: true } },
    },
  })

  if (row === null) return null

  return {
    id: row.id,
    name: row.name,
    schedule: row.schedule,
    days: row.days.map((day) => day.weekday),
  }
}

/**
 * =============================================================================
 * A CONSULTA CENTRAL DO SISTEMA — INV-01, US-13
 * =============================================================================
 *
 * Alunos de uma turma **em um dia específico da semana**.
 *
 * É a razão de o `EnrollmentDay` existir. O cenário que ela resolve:
 *
 *   Joãozinho matriculado só na terça  -> NÃO aparece na quinta
 *   Maria matriculada terça e quinta   -> aparece nos dois dias
 *
 * ---------------------------------------------------------------------------
 * Três decisões visíveis nesta implementação
 * ---------------------------------------------------------------------------
 *
 * 1. **A autorização é parte da consulta.** `teacherId` filtra a turma dentro
 *    do `where`. Não há verificação anterior que alguém possa esquecer — e
 *    não há como chamar esta função sem informar o professor.
 *
 * 2. **A projeção é fixa e mínima.** Retorna `{ id, name }`. O dado protegido
 *    nunca sai do banco: não existe mapeamento removendo campos depois,
 *    porque o que não é buscado não pode vazar (INV-06).
 *
 * 3. **Uma única ida ao banco.** Buscar matrículas e depois os alunos, um a
 *    um, produziria dezenas de consultas — inaceitável para uma tela aberta
 *    na quadra, com rede móvel, contra um orçamento de menos de um segundo
 *    (NFR-07).
 * =============================================================================
 */
export async function findStudentsInClassOnDay(
  teacherId: string,
  branchId: string,
  classId: string,
  weekday: Weekday,
  reference: Date,
): Promise<readonly TeacherStudentView[]> {
  return prisma.student.findMany({
    where: {
      branchId,
      active: true,
      enrollments: {
        some: {
          classId,
          branchId,
          active: true,
          // INV-01: a matrícula precisa incluir ESTE dia.
          days: { some: { weekday } },
          // RN-99: matrícula com início futuro ainda não aparece.
          startedAt: { lte: reference },
          // A turma precisa ser deste professor — autorização na consulta.
          class: { teacherId, active: true },
        },
      },
    },
    orderBy: { name: 'asc' },
    // ⚠️ Allow list. Um campo novo em `Student` não aparece aqui sem
    // alteração deliberada deste arquivo.
    select: { id: true, name: true },
  })
}

/**
 * Verifica se a turma pertence ao professor.
 *
 * Usada antes de renderizar a tela da lista, para que o acesso por
 * identificador direto seja negado com registro (RN-97) em vez de devolver
 * lista vazia — que pareceria "turma sem alunos" e confundiria o professor.
 */
export async function teacherOwnsClass(
  teacherId: string,
  branchId: string,
  classId: string,
): Promise<boolean> {
  const count = await prisma.class.count({
    where: { id: classId, teacherId, branchId },
  })
  return count > 0
}
