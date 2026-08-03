import { requireOwner } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { findExpensesInPeriod } from '@/lib/db/expenses'
import { findCategories } from '@/lib/db/expense-categories'
import { findPaymentsForReport } from '@/lib/db/reports'
import { findCutoffDate } from '@/lib/db/cutoff'
import { periodResult, totalSpent } from '@/lib/domain/expense'
import { revenueInPeriod } from '@/lib/domain/reporting'
import { ExpenseManagement } from '@/components/app/ExpenseManagement'

/**
 * Despesas e resultado do mês — US-15.
 *
 * O período é o **mês corrente**. Um seletor de período seria escolha a mais
 * numa tela que responde a uma pergunta simples: como está o mês.
 *
 * ⚠️ Sem cache (D-09). Resultado financeiro desatualizado é o que fazia a
 * planilha não merecer confiança.
 */

export const dynamic = 'force-dynamic'

const MONTH_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export default async function ExpensesPage() {
  const branch = await readActiveBranchCookie()
  const { scope } = await requireOwner(branch)

  const now = new Date()
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0))
  // Dia 0 do mês seguinte é o último dia deste mês — evita a aritmética de
  // "quantos dias tem fevereiro".
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59))

  const [expenses, categories, payments, cutoff] = await Promise.all([
    findExpensesInPeriod(scope, from, to),
    findCategories(scope),
    findPaymentsForReport(scope, from, to),
    findCutoffDate(),
  ])

  // ⚠️ U4 — competência, não caixa (C2=A). Uma definição só de "receita do
  // mês" no sistema inteiro; sem isso, esta tela e /reports mostrariam
  // números diferentes para o mesmo março.
  const income = revenueInPeriod(payments, from, to, cutoff)
  const spent = totalSpent(expenses)

  const label = MONTH_FORMATTER.format(from)

  return (
    <ExpenseManagement
      expenses={expenses}
      categories={categories}
      summary={{ income, spent, result: periodResult(income, spent) }}
      monthLabel={label.charAt(0).toUpperCase() + label.slice(1)}
    />
  )
}
