/**
 * Repositório de despesas — US-15.
 *
 * ⚠️ Assimetria deliberada em relação a `payments.ts`: aqui existem `update` e
 * `delete`; lá existe apenas estorno.
 *
 * O critério é quem é afetado. A família pode questionar uma cobrança; a
 * despesa é a contabilidade do dono consigo mesmo (RN-125, RN-126).
 */

import type { BranchScope } from '../domain/branch'
import type { Cents } from '../domain/money'
import { prisma } from './client'

export interface ExpenseInput {
  readonly categoryId: string
  readonly description: string
  readonly amount: Cents
  readonly spentAt: Date
  readonly note?: string | undefined
}

export interface ExpenseDetail {
  readonly id: string
  readonly categoryId: string
  readonly categoryName: string
  readonly description: string
  readonly amount: Cents
  readonly spentAt: Date
  readonly note: string | null
}

const DETAIL_SELECT = {
  id: true,
  categoryId: true,
  description: true,
  amount: true,
  spentAt: true,
  note: true,
  category: { select: { name: true } },
} as const

type ExpenseRow = {
  id: string
  categoryId: string
  description: string
  amount: number
  spentAt: Date
  note: string | null
  category: { name: string }
}

function toDetail(row: ExpenseRow): ExpenseDetail {
  return {
    id: row.id,
    categoryId: row.categoryId,
    categoryName: row.category.name,
    description: row.description,
    amount: row.amount,
    spentAt: row.spentAt,
    note: row.note,
  }
}

export async function createExpense(
  scope: BranchScope,
  data: ExpenseInput,
): Promise<{ id: string }> {
  return prisma.expense.create({
    data: {
      branchId: scope.active,
      categoryId: data.categoryId,
      description: data.description,
      amount: data.amount,
      spentAt: data.spentAt,
      note: data.note ?? null,
    },
    select: { id: true },
  })
}

export async function updateExpense(
  scope: BranchScope,
  id: string,
  data: ExpenseInput,
): Promise<void> {
  await prisma.expense.updateMany({
    where: { id, branchId: { in: [...scope.allowed] } },
    data: {
      categoryId: data.categoryId,
      description: data.description,
      amount: data.amount,
      spentAt: data.spentAt,
      note: data.note ?? null,
    },
  })
}

export async function deleteExpense(scope: BranchScope, id: string): Promise<void> {
  // `deleteMany` com filtro de filial: um id de outra filial não apaga nada,
  // em vez de apagar o registro alheio.
  await prisma.expense.deleteMany({
    where: { id, branchId: { in: [...scope.allowed] } },
  })
}

export function findExpenseById(
  scope: BranchScope,
  id: string,
): Promise<ExpenseDetail | null> {
  return prisma.expense
    .findFirst({
      where: { id, branchId: { in: [...scope.allowed] } },
      select: DETAIL_SELECT,
    })
    .then((row) => (row === null ? null : toDetail(row)))
}

export async function findExpensesInPeriod(
  scope: BranchScope,
  from: Date,
  to: Date,
): Promise<ExpenseDetail[]> {
  const rows = await prisma.expense.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      spentAt: { gte: from, lte: to },
    },
    orderBy: [{ spentAt: 'desc' }, { createdAt: 'desc' }],
    select: DETAIL_SELECT,
  })

  return rows.map(toDetail)
}

/** Usada pela RN-131: categoria com despesa lançada não é excluída. */
export function countExpensesOfCategory(
  scope: BranchScope,
  categoryId: string,
): Promise<number> {
  return prisma.expense.count({
    where: { categoryId, branchId: { in: [...scope.allowed] } },
  })
}
