/**
 * Repositório de turmas — US-07, US-08.
 */

import type { Weekday } from '@prisma/client'
import type { BranchScope } from '../domain/branch'
import type { PriceTier } from '../domain/class'
import { prisma } from './client'

export interface ClassInput {
  readonly name: string
  readonly level?: string | undefined
  readonly schedule: string
  readonly teacherId?: string | undefined
  readonly days: readonly Weekday[]
}

export interface ClassDetail {
  readonly id: string
  readonly name: string
  readonly level: string | null
  readonly schedule: string
  readonly teacherId: string | null
  readonly teacherName: string | null
  readonly active: boolean
  readonly days: readonly Weekday[]
  readonly prices: readonly PriceTier[]
}

export interface ClassListItem {
  readonly id: string
  readonly name: string
  readonly schedule: string
  readonly teacherName: string | null
  readonly active: boolean
  readonly days: readonly Weekday[]
  readonly enrollmentCount: number
}

export async function findClasses(
  scope: BranchScope,
  options: { readonly includeInactive?: boolean } = {},
): Promise<ClassListItem[]> {
  const rows = await prisma.class.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      ...(options.includeInactive === true ? {} : { active: true }),
    },
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      schedule: true,
      active: true,
      teacher: { select: { name: true } },
      days: { select: { weekday: true } },
      // Contagem na mesma consulta: buscar matrículas por turma, uma a uma,
      // produziria uma ida ao banco por linha da lista.
      _count: { select: { enrollments: { where: { active: true } } } },
    },
  })

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    schedule: row.schedule,
    teacherName: row.teacher?.name ?? null,
    active: row.active,
    days: row.days.map((day) => day.weekday),
    enrollmentCount: row._count.enrollments,
  }))
}

export async function findClassById(
  scope: BranchScope,
  id: string,
): Promise<ClassDetail | null> {
  const row = await prisma.class.findFirst({
    where: { id, branchId: { in: [...scope.allowed] } },
    select: {
      id: true,
      name: true,
      level: true,
      schedule: true,
      teacherId: true,
      active: true,
      teacher: { select: { name: true } },
      days: { select: { weekday: true } },
      prices: { select: { dayCount: true, amount: true }, orderBy: { dayCount: 'asc' } },
    },
  })

  if (row === null) return null

  return {
    id: row.id,
    name: row.name,
    level: row.level,
    schedule: row.schedule,
    teacherId: row.teacherId,
    teacherName: row.teacher?.name ?? null,
    active: row.active,
    days: row.days.map((day) => day.weekday),
    prices: row.prices,
  }
}

/**
 * Cria turma e seus dias em transação.
 *
 * Turma sem dia não pode ser matriculada e não aparece em lista alguma —
 * gravar em operações separadas deixaria uma janela nesse estado.
 */
export async function createClass(
  scope: BranchScope,
  data: ClassInput,
): Promise<{ id: string }> {
  return prisma.class.create({
    data: {
      branchId: scope.active,
      name: data.name,
      level: data.level ?? null,
      schedule: data.schedule,
      teacherId: data.teacherId ?? null,
      days: { create: data.days.map((weekday) => ({ weekday })) },
    },
    select: { id: true },
  })
}

/**
 * Atualiza turma e substitui seus dias, em transação.
 *
 * ⚠️ A verificação da RN-68 — não remover dia usado por matrícula ativa —
 * acontece na ação, antes de chamar esta função, porque depende de consulta
 * e de mensagem ao usuário.
 */
export async function updateClass(
  scope: BranchScope,
  id: string,
  data: ClassInput,
): Promise<void> {
  await prisma.$transaction([
    prisma.class.updateMany({
      where: { id, branchId: { in: [...scope.allowed] } },
      data: {
        name: data.name,
        level: data.level ?? null,
        schedule: data.schedule,
        teacherId: data.teacherId ?? null,
      },
    }),
    prisma.classDay.deleteMany({
      where: { classId: id, weekday: { notIn: [...data.days] } },
    }),
    ...data.days.map((weekday) =>
      prisma.classDay.upsert({
        where: { classId_weekday: { classId: id, weekday } },
        create: { classId: id, weekday },
        update: {},
      }),
    ),
  ])
}

/** Substitui a tabela de preços inteira. */
export async function setClassPrices(
  scope: BranchScope,
  classId: string,
  prices: readonly PriceTier[],
): Promise<void> {
  const target = await prisma.class.findFirst({
    where: { id: classId, branchId: { in: [...scope.allowed] } },
    select: { id: true },
  })
  if (target === null) return

  await prisma.$transaction([
    prisma.classPrice.deleteMany({
      where: { classId, dayCount: { notIn: prices.map((tier) => tier.dayCount) } },
    }),
    ...prices.map((tier) =>
      prisma.classPrice.upsert({
        where: { classId_dayCount: { classId, dayCount: tier.dayCount } },
        create: { classId, dayCount: tier.dayCount, amount: tier.amount },
        update: { amount: tier.amount },
      }),
    ),
  ])
}

export async function setClassActive(
  scope: BranchScope,
  id: string,
  active: boolean,
): Promise<void> {
  await prisma.class.updateMany({
    where: { id, branchId: { in: [...scope.allowed] } },
    data: { active },
  })
}

/**
 * Conta matrículas ativas que usam determinados dias.
 *
 * Alimenta a RN-68: remover um dia da turma é recusado se houver matrícula
 * ativa nele. Sem essa regra, o aluno sumiria da lista sem que ninguém
 * entendesse por quê.
 */
export function countActiveEnrollmentsUsingDays(
  scope: BranchScope,
  classId: string,
  days: readonly Weekday[],
): Promise<number> {
  return prisma.enrollment.count({
    where: {
      classId,
      branchId: { in: [...scope.allowed] },
      active: true,
      days: { some: { weekday: { in: [...days] } } },
    },
  })
}

/** Turmas ativas de um professor. Usada na validação de vínculo. */
export function findClassesOfTeacher(
  scope: BranchScope,
  teacherId: string,
): Promise<{ id: string; name: string }[]> {
  return prisma.class.findMany({
    where: { teacherId, branchId: { in: [...scope.allowed] }, active: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  })
}
