/**
 * Repositório de alunos — US-04, US-05.
 *
 * ⚠️ Toda consulta recebe `BranchScope` (INV-08). O tipo não tem construtor
 * público — só as guardas o produzem —, então uma consulta sem escopo não
 * compila.
 */

import type { BranchScope } from '../domain/branch'
import { prisma } from './client'

export interface StudentInput {
  readonly name: string
  readonly birthDate: Date
  readonly phone?: string | undefined
  readonly guardianName?: string | undefined
  readonly guardianPhone?: string | undefined
  /** Apenas dígitos (RN-58). */
  readonly guardianCpf?: string | undefined
}

/** Projeção completa. Exclusiva do papel OWNER. */
export interface StudentDetail {
  readonly id: string
  readonly name: string
  readonly birthDate: Date
  readonly phone: string | null
  readonly guardianName: string | null
  readonly guardianPhone: string | null
  readonly guardianCpf: string | null
  readonly active: boolean
}

/** Projeção de lista. Sem CPF — não é necessário para escolher um aluno. */
export interface StudentListItem {
  readonly id: string
  readonly name: string
  readonly birthDate: Date
  readonly active: boolean
}

const DETAIL_SELECT = {
  id: true,
  name: true,
  birthDate: true,
  phone: true,
  guardianName: true,
  guardianPhone: true,
  guardianCpf: true,
  active: true,
} as const

const LIST_SELECT = {
  id: true,
  name: true,
  birthDate: true,
  active: true,
} as const

export function findStudents(
  scope: BranchScope,
  options: { readonly includeInactive?: boolean } = {},
): Promise<StudentListItem[]> {
  return prisma.student.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      ...(options.includeInactive === true ? {} : { active: true }),
    },
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
    select: LIST_SELECT,
  })
}

/**
 * Busca por nome.
 *
 * `mode: 'insensitive'` importa: o dono digita "joão" e o cadastro tem
 * "João". Sem isso, a busca falharia justamente no uso mais comum.
 */
export function searchStudentsByName(
  scope: BranchScope,
  term: string,
): Promise<StudentListItem[]> {
  return prisma.student.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      active: true,
      name: { contains: term, mode: 'insensitive' },
    },
    orderBy: { name: 'asc' },
    take: 50,
    select: LIST_SELECT,
  })
}

export function findStudentById(
  scope: BranchScope,
  id: string,
): Promise<StudentDetail | null> {
  return prisma.student.findFirst({
    // `findFirst` com filtro de filial, não `findUnique` por id: informar o
    // identificador de um aluno de outra filial não pode devolver dado
    // algum (RN-103).
    where: { id, branchId: { in: [...scope.allowed] } },
    select: DETAIL_SELECT,
  })
}

/** Localiza irmãos pelo CPF do responsável, apesar da decisão Q2=A. */
export function findSiblingsByGuardianCpf(
  scope: BranchScope,
  guardianCpf: string,
): Promise<StudentListItem[]> {
  return prisma.student.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      guardianCpf,
      active: true,
    },
    orderBy: { name: 'asc' },
    select: LIST_SELECT,
  })
}

/**
 * Traduz campo ausente para `null`.
 *
 * ⚠️ Necessário por causa do `exactOptionalPropertyTypes`: no domínio, campo
 * opcional é `string | undefined`; no banco, coluna opcional é `string | null`.
 * São conceitos diferentes — "não informado" e "informado como vazio" —, e o
 * TypeScript recusa a mistura, com razão.
 *
 * A tradução acontece **aqui**, na fronteira com o banco, e não vaza para o
 * domínio nem para a camada de ações.
 */
function orNull(value: string | undefined): string | null {
  return value === undefined ? null : value
}

function toColumns(data: StudentInput) {
  return {
    name: data.name,
    birthDate: data.birthDate,
    phone: orNull(data.phone),
    guardianName: orNull(data.guardianName),
    guardianPhone: orNull(data.guardianPhone),
    guardianCpf: orNull(data.guardianCpf),
  }
}

export function createStudent(
  scope: BranchScope,
  data: StudentInput,
): Promise<StudentDetail> {
  return prisma.student.create({
    // RN-100: o registro recebe a filial ativa.
    data: { ...toColumns(data), branchId: scope.active },
    select: DETAIL_SELECT,
  })
}

export async function updateStudent(
  scope: BranchScope,
  id: string,
  data: StudentInput,
): Promise<StudentDetail> {
  // `updateMany` com filtro de filial, seguido de leitura: garante que a
  // alteração não alcance registro de outra filial.
  await prisma.student.updateMany({
    where: { id, branchId: { in: [...scope.allowed] } },
    data: toColumns(data),
  })
  return findStudentById(scope, id) as Promise<StudentDetail>
}

/**
 * Inativa o aluno e encerra suas matrículas ativas, em transação (RN-62).
 *
 * Separar as duas operações deixaria o aluno inativo com matrícula ativa —
 * estado em que ele sumiria das listas mas continuaria gerando vencimento.
 */
export async function deactivateStudent(
  scope: BranchScope,
  id: string,
  endedAt: Date,
): Promise<void> {
  await prisma.$transaction([
    prisma.student.updateMany({
      where: { id, branchId: { in: [...scope.allowed] } },
      data: { active: false },
    }),
    prisma.enrollment.updateMany({
      where: { studentId: id, branchId: { in: [...scope.allowed] }, active: true },
      data: { active: false, endedAt },
    }),
  ])
}

export async function reactivateStudent(scope: BranchScope, id: string): Promise<void> {
  await prisma.student.updateMany({
    where: { id, branchId: { in: [...scope.allowed] } },
    data: { active: true },
  })
}

/** Alimenta a regra RN-61: aluno com histórico financeiro não é excluído. */
export async function hasFinancialHistory(
  scope: BranchScope,
  id: string,
): Promise<boolean> {
  const count = await prisma.enrollment.count({
    where: { studentId: id, branchId: { in: [...scope.allowed] } },
  })
  return count > 0
}
