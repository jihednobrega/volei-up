/**
 * Repositório de matrículas — US-09, US-10, US-12.
 *
 * ⚠️ Entidade central do sistema. Cinco componentes dependem dela.
 */

import type { Weekday } from '@prisma/client'
import type { BranchScope } from '../domain/branch'
import type { Cents } from '../domain/money'
import { prisma } from './client'

export interface EnrollmentInput {
  readonly studentId: string
  readonly classId: string
  readonly days: readonly Weekday[]
  readonly monthlyAmount: Cents
  readonly dueDay: number
  readonly startedAt: Date
}

export interface EnrollmentDetail {
  readonly id: string
  readonly studentId: string
  readonly studentName: string
  readonly classId: string
  readonly className: string
  readonly schedule: string
  readonly days: readonly Weekday[]
  readonly monthlyAmount: Cents
  readonly nextAmount: Cents | null
  readonly nextAmountEffectiveFrom: Date | null
  readonly dueDay: number
  readonly startedAt: Date
  readonly endedAt: Date | null
  readonly active: boolean
}

const DETAIL_SELECT = {
  id: true,
  studentId: true,
  classId: true,
  monthlyAmount: true,
  nextAmount: true,
  nextAmountEffectiveFrom: true,
  dueDay: true,
  startedAt: true,
  endedAt: true,
  active: true,
  student: { select: { name: true } },
  class: { select: { name: true, schedule: true } },
  days: { select: { weekday: true } },
} as const

type EnrollmentRow = {
  id: string
  studentId: string
  classId: string
  monthlyAmount: number
  nextAmount: number | null
  nextAmountEffectiveFrom: Date | null
  dueDay: number
  startedAt: Date
  endedAt: Date | null
  active: boolean
  student: { name: string }
  class: { name: string; schedule: string }
  days: { weekday: Weekday }[]
}

function toDetail(row: EnrollmentRow): EnrollmentDetail {
  return {
    id: row.id,
    studentId: row.studentId,
    studentName: row.student.name,
    classId: row.classId,
    className: row.class.name,
    schedule: row.class.schedule,
    days: row.days.map((day) => day.weekday),
    monthlyAmount: row.monthlyAmount,
    nextAmount: row.nextAmount,
    nextAmountEffectiveFrom: row.nextAmountEffectiveFrom,
    dueDay: row.dueDay,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
    active: row.active,
  }
}

/**
 * Cria matrícula e seus dias em **transação única**.
 *
 * ⚠️ Gravar em operações separadas deixaria uma janela em que a matrícula
 * existe sem dia algum. Nesse estado, o aluno não apareceria em lista
 * nenhuma — violando o INV-01 — e ninguém saberia por quê.
 */
export async function createEnrollment(
  scope: BranchScope,
  data: EnrollmentInput,
): Promise<{ id: string }> {
  return prisma.enrollment.create({
    data: {
      branchId: scope.active,
      studentId: data.studentId,
      classId: data.classId,
      monthlyAmount: data.monthlyAmount,
      dueDay: data.dueDay,
      startedAt: data.startedAt,
      days: { create: data.days.map((weekday) => ({ weekday })) },
    },
    select: { id: true },
  })
}

export async function findEnrollmentById(
  scope: BranchScope,
  id: string,
): Promise<EnrollmentDetail | null> {
  const row = await prisma.enrollment.findFirst({
    where: { id, branchId: { in: [...scope.allowed] } },
    select: DETAIL_SELECT,
  })
  return row === null ? null : toDetail(row)
}

export async function findEnrollmentsOfStudent(
  scope: BranchScope,
  studentId: string,
): Promise<EnrollmentDetail[]> {
  const rows = await prisma.enrollment.findMany({
    where: { studentId, branchId: { in: [...scope.allowed] } },
    orderBy: [{ active: 'desc' }, { startedAt: 'desc' }],
    select: DETAIL_SELECT,
  })
  return rows.map(toDetail)
}

export async function findEnrollmentsOfClass(
  scope: BranchScope,
  classId: string,
): Promise<EnrollmentDetail[]> {
  const rows = await prisma.enrollment.findMany({
    where: { classId, branchId: { in: [...scope.allowed] }, active: true },
    orderBy: { student: { name: 'asc' } },
    select: DETAIL_SELECT,
  })
  return rows.map(toDetail)
}

/** Verifica duplicidade antes de matricular (RN-82). */
export async function hasActiveEnrollmentInClass(
  scope: BranchScope,
  studentId: string,
  classId: string,
): Promise<boolean> {
  const count = await prisma.enrollment.count({
    where: { studentId, classId, branchId: { in: [...scope.allowed] }, active: true },
  })
  return count > 0
}

/**
 * Matrículas ativas do aluno em outras turmas, com dias e horário.
 *
 * Alimenta a detecção de conflito de horário (RN-83) — que **avisa**, não
 * bloqueia.
 */
export async function findOtherActiveEnrollments(
  scope: BranchScope,
  studentId: string,
  exceptClassId?: string,
): Promise<
  { classId: string; className: string; schedule: string; days: Weekday[] }[]
> {
  const rows = await prisma.enrollment.findMany({
    where: {
      studentId,
      branchId: { in: [...scope.allowed] },
      active: true,
      ...(exceptClassId === undefined ? {} : { classId: { not: exceptClassId } }),
    },
    select: {
      classId: true,
      class: { select: { name: true, schedule: true } },
      days: { select: { weekday: true } },
    },
  })

  return rows.map((row) => ({
    classId: row.classId,
    className: row.class.name,
    schedule: row.class.schedule,
    days: row.days.map((day) => day.weekday),
  }))
}

/** Substitui os dias da matrícula, em transação. */
export async function setEnrollmentDays(
  scope: BranchScope,
  id: string,
  days: readonly Weekday[],
): Promise<void> {
  const target = await prisma.enrollment.findFirst({
    where: { id, branchId: { in: [...scope.allowed] } },
    select: { id: true },
  })
  if (target === null) return

  await prisma.$transaction([
    prisma.enrollmentDay.deleteMany({
      where: { enrollmentId: id, weekday: { notIn: [...days] } },
    }),
    ...days.map((weekday) =>
      prisma.enrollmentDay.upsert({
        where: { enrollmentId_weekday: { enrollmentId: id, weekday } },
        create: { enrollmentId: id, weekday },
        update: {},
      }),
    ),
  ])
}

/**
 * Agenda um novo valor — RN-86.
 *
 * ⚠️ **Não sobrescreve `monthlyAmount`.** Grava o valor futuro com a data de
 * vigência. O valor em vigor é sempre derivado por `amountInForce`, nunca
 * promovido por rotina.
 *
 * RN-89: uma nova alteração antes da vigência anterior substitui a pendente,
 * não empilha.
 */
export async function scheduleAmountChange(
  scope: BranchScope,
  id: string,
  nextAmount: Cents,
  effectiveFrom: Date,
): Promise<void> {
  await prisma.enrollment.updateMany({
    where: { id, branchId: { in: [...scope.allowed] } },
    data: { nextAmount, nextAmountEffectiveFrom: effectiveFrom },
  })
}

/**
 * Define o valor corrente diretamente.
 *
 * Usada apenas na **criação** da matrícula e para cancelar uma alteração
 * pendente. Nunca para aplicar uma alteração — essa passa por
 * `scheduleAmountChange`.
 */
export async function setCurrentAmount(
  scope: BranchScope,
  id: string,
  monthlyAmount: Cents,
): Promise<void> {
  await prisma.enrollment.updateMany({
    where: { id, branchId: { in: [...scope.allowed] } },
    data: { monthlyAmount, nextAmount: null, nextAmountEffectiveFrom: null },
  })
}

export async function setDueDay(
  scope: BranchScope,
  id: string,
  dueDay: number,
): Promise<void> {
  await prisma.enrollment.updateMany({
    where: { id, branchId: { in: [...scope.allowed] } },
    data: { dueDay },
  })
}

/** Encerra a matrícula na data informada (RN-84, Q7=A). */
export async function endEnrollment(
  scope: BranchScope,
  id: string,
  endedAt: Date,
): Promise<void> {
  await prisma.enrollment.updateMany({
    where: { id, branchId: { in: [...scope.allowed] } },
    data: { active: false, endedAt },
  })
}
