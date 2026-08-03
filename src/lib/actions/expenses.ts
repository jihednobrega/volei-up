'use server'

/**
 * Ações de despesa — US-15.
 *
 * ⚠️ Assimetria deliberada em relação a `payments.ts`: aqui existem edição e
 * exclusão; lá existe apenas estorno.
 *
 * O critério está no `business-rules.md` e vale repetir: a família pode
 * questionar uma cobrança, e por isso o histórico de pagamento é imutável. A
 * despesa é a contabilidade do dono consigo mesmo (RN-125, RN-126).
 */

import { revalidatePath } from 'next/cache'

import { requireOwner } from '../auth'
import {
  countExpensesOfCategory,
  createExpense,
  deleteExpense,
  findExpenseById,
  findExpensesInPeriod,
  updateExpense,
  type ExpenseDetail,
} from '../db/expenses'
import {
  createCategory,
  findCategories,
  findCategoryById,
  findCategoryByName,
  setCategoryActive,
  type CategoryDetail,
} from '../db/expense-categories'
import { findPaymentsForReport } from '../db/reports'
import { findCutoffDate } from '../db/cutoff'
import { recordChangeEvent } from '../db/audit'
import { parseCents } from '../domain/money'
import { revenueInPeriod } from '../domain/reporting'
import { periodResult, totalSpent } from '../domain/expense'
import { failure, handleAction, success, type ActionResult } from '../infra/error'
import {
  expenseCategorySchema,
  expenseSchema,
  toggleCategorySchema,
} from '../schemas/expense'
import { readActiveBranchCookie } from './branches'

function readExpenseForm(formData: FormData, amount: number) {
  const note = String(formData.get('note') ?? '').trim()

  return {
    categoryId: formData.get('categoryId'),
    description: formData.get('description'),
    amount,
    spentAt: formData.get('spentAt'),
    note: note === '' ? undefined : note,
  }
}

export async function createExpenseAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    // Texto brasileiro, não número. Ver a nota em `payments.ts`.
    const amount = parseCents(String(formData.get('amount') ?? ''))
    if (amount === null) return failure('O valor da despesa não é um número válido.')

    const parsed = expenseSchema.safeParse(readExpenseForm(formData, amount))
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    // A categoria precisa ser da mesma filial: a consulta já filtra pelo
    // escopo, então null significa "de outra filial ou inexistente".
    const category = await findCategoryById(scope, parsed.data.categoryId)
    if (category === null) return failure('Categoria não encontrada.')

    const created = await createExpense(scope, parsed.data)

    await recordChangeEvent({
      action: 'CREATE',
      actorId: user.id,
      target: 'EXPENSE',
      targetId: created.id,
      branchId: scope.active,
      newValue: { amount: parsed.data.amount, categoryId: parsed.data.categoryId },
    })

    revalidatePath('/expenses')
    return success(created)
  })
}

export async function updateExpenseAction(
  expenseId: string,
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const amount = parseCents(String(formData.get('amount') ?? ''))
    if (amount === null) return failure('O valor da despesa não é um número válido.')

    const parsed = expenseSchema.safeParse(readExpenseForm(formData, amount))
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    const existing = await findExpenseById(scope, expenseId)
    if (existing === null) return failure('Despesa não encontrada.')

    const category = await findCategoryById(scope, parsed.data.categoryId)
    if (category === null) return failure('Categoria não encontrada.')

    await updateExpense(scope, expenseId, parsed.data)

    await recordChangeEvent({
      action: 'UPDATE',
      actorId: user.id,
      target: 'EXPENSE',
      targetId: expenseId,
      branchId: scope.active,
      previousValue: { amount: existing.amount },
      newValue: { amount: parsed.data.amount },
    })

    revalidatePath('/expenses')
    return success()
  })
}

export async function deleteExpenseAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const expenseId = String(formData.get('expenseId') ?? '')
    const existing = await findExpenseById(scope, expenseId)
    if (existing === null) return failure('Despesa não encontrada.')

    await deleteExpense(scope, expenseId)

    // A despesa some da tela, mas o evento fica — com o valor, que é o que
    // permite explicar uma diferença no resultado do mês (RN-126).
    await recordChangeEvent({
      action: 'DEACTIVATE',
      actorId: user.id,
      target: 'EXPENSE',
      targetId: expenseId,
      branchId: scope.active,
      previousValue: { amount: existing.amount, description: existing.description },
    })

    revalidatePath('/expenses')
    return success()
  })
}

// =============================================================================
// Categorias
// =============================================================================

export async function createCategoryAction(
  formData: FormData,
): Promise<ActionResult<CategoryDetail>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = expenseCategorySchema.safeParse({ name: formData.get('name') })
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Informe o nome da categoria.')
    }

    // RN-130: sem diferenciar maiúsculas. "Material" e "material" seriam duas
    // categorias na tela e uma divisão inútil no relatório.
    const duplicate = await findCategoryByName(scope, parsed.data.name)
    if (duplicate !== null) {
      return failure(`Já existe uma categoria chamada "${duplicate.name}".`)
    }

    const created = await createCategory(scope, parsed.data.name)

    await recordChangeEvent({
      action: 'CREATE',
      actorId: user.id,
      target: 'EXPENSE',
      targetId: created.id,
      branchId: scope.active,
    })

    revalidatePath('/expenses')
    return success(created)
  })
}

/**
 * Ativa ou inativa a categoria — RN-131, RN-132.
 *
 * ⚠️ **Não existe ação de exclusão de categoria.** Quando o dono tenta
 * remover uma categoria em uso, esta ação explica o caminho em vez de recusar
 * secamente.
 */
export async function toggleCategoryAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = toggleCategorySchema.safeParse({
      categoryId: formData.get('categoryId'),
      active: formData.get('active') === 'true',
    })

    if (!parsed.success) return failure('Não foi possível identificar a categoria.')

    const category = await findCategoryById(scope, parsed.data.categoryId)
    if (category === null) return failure('Categoria não encontrada.')

    await setCategoryActive(scope, parsed.data.categoryId, parsed.data.active)

    await recordChangeEvent({
      action: parsed.data.active ? 'UPDATE' : 'DEACTIVATE',
      actorId: user.id,
      target: 'EXPENSE',
      targetId: parsed.data.categoryId,
      branchId: scope.active,
    })

    revalidatePath('/expenses')
    return success()
  })
}

/** Alimenta a mensagem que explica por que a categoria não pode ser excluída. */
export async function categoryUsageAction(
  categoryId: string,
): Promise<ActionResult<number>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)
    return success(await countExpensesOfCategory(scope, categoryId))
  })
}

export async function listCategoriesAction(
  includeInactive = false,
): Promise<ActionResult<CategoryDetail[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)
    return success(await findCategories(scope, { includeInactive }))
  })
}

// =============================================================================
// Resultado do período
// =============================================================================

export interface PeriodSummary {
  readonly income: number
  readonly spent: number
  readonly result: number
}

/**
 * Receitas, despesas e resultado de um período — US-15.
 *
 * ⚠️ O resultado **pode ser negativo, e isso não é erro**. Um mês no vermelho
 * é literalmente a pergunta da história: "saber se o mês fechou positivo".
 *
 * ---------------------------------------------------------------------------
 * ⚠️ ALTERADO NA U4 — DE CAIXA PARA COMPETÊNCIA (esclarecimento C2=A)
 * ---------------------------------------------------------------------------
 *
 * Esta função somava por `paidAt`: o dinheiro que entrou no mês. Agora usa
 * `revenueInPeriod`, que atribui cada pagamento ao mês que ele **cobre**
 * (RN-156 a RN-158).
 *
 * O motivo não é preferência contábil: sem a mudança, esta tela e os
 * relatórios da U4 mostrariam **dois valores diferentes para "receita de
 * março"**, sem nada explicando a diferença. É o tipo de discrepância que
 * destrói a confiança no sistema inteiro — o mesmo risco que motivou proibir
 * cache em dado financeiro (D-09).
 *
 * A U3 não estava errada. Ela respondia outra pergunta.
 */
export async function periodSummaryAction(
  from: Date,
  to: Date,
): Promise<ActionResult<PeriodSummary>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const [payments, expenses, cutoff] = await Promise.all([
      // Faixa alargada: um pagamento referente a março pode ter sido pago em
      // maio, e a atribuição só é decidida em memória.
      findPaymentsForReport(scope, from, to),
      findExpensesInPeriod(scope, from, to),
      findCutoffDate(),
    ])

    const income = revenueInPeriod(payments, from, to, cutoff)
    const spent = totalSpent(expenses)

    return success({ income, spent, result: periodResult(income, spent) })
  })
}

export async function listExpensesAction(
  from: Date,
  to: Date,
): Promise<ActionResult<ExpenseDetail[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)
    return success(await findExpensesInPeriod(scope, from, to))
  })
}
