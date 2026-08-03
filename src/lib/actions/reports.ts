'use server'

/**
 * =============================================================================
 * AÇÕES DE RELATÓRIO — US-17, US-18
 * =============================================================================
 *
 * ⚠️ Nada aqui é armazenado. Todo número é derivado na leitura.
 *
 * Um relatório gravado ficaria desatualizado no instante em que um pagamento
 * fosse estornado — e um relatório que discorda dos lançamentos é pior que
 * relatório nenhum.
 * =============================================================================
 */

import { requireOwner } from '../auth'
import { findCutoffDate } from '../db/cutoff'
import {
  findActiveEnrollmentsForDues,
  findMonthPaymentsFor,
  type DueCandidateRow,
} from '../db/dues'
import {
  findClassesForReport,
  findEnrollmentsForDelinquency,
  findExpensesForReport,
  findPaymentsForReport,
} from '../db/reports'
import { findPaymentsByMonth } from '../db/payments'
import { isDueOn, recipientOf } from '../domain/billing'
import { pendingMonths, sortByOldest, type PendingMonth } from '../domain/delinquency'
import { amountInForce } from '../domain/enrollment'
import { periodResult, totalSpent } from '../domain/expense'
import { settlementOf, startOfMonth } from '../domain/payment'
import {
  backdatedRevenue,
  comparePeriods,
  countExempt,
  revenueByClass,
  revenueInPeriod,
  type PeriodComparison,
} from '../domain/reporting'
import { handleAction, success, type ActionResult } from '../infra/error'
import { readActiveBranchCookie } from './branches'

/** Converte a linha do banco no formato que `amountInForce` consome. */
function amountStateOf(row: {
  monthlyAmount: number
  nextAmount: number | null
  nextAmountEffectiveFrom: Date | null
}) {
  return {
    monthlyAmount: row.monthlyAmount,
    nextAmount: row.nextAmount,
    nextAmountEffectiveFrom: row.nextAmountEffectiveFrom,
  }
}

// =============================================================================
// Vencimentos do dia — US-16
// =============================================================================

export interface DueToday {
  readonly enrollmentId: string
  readonly studentId: string
  readonly studentName: string
  readonly className: string
  readonly amount: number
  readonly settled: boolean
  readonly hasContact: boolean
}

/**
 * Vencimentos de hoje — a primeira coisa da tela inicial do dono.
 *
 * ⚠️ O filtro de vencimento acontece **aqui**, não no banco: ele depende de
 * `amountInForce`, que é derivação com data de referência (RN-110).
 *
 * A matrícula já quitada **continua na lista**, marcada (RN-143). Removê-la
 * faria o dono se perguntar se esqueceu alguém — e conferir na mão, que é o
 * trabalho que o sistema veio eliminar.
 */
export async function duesTodayAction(
  reference: Date,
): Promise<ActionResult<DueToday[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const candidates = await findActiveEnrollmentsForDues(scope)
    const month = startOfMonth(reference)

    // Isento sai aqui, antes de qualquer outra coisa (RN-147).
    const due = candidates.filter((row) =>
      isDueOn(row, amountInForce(amountStateOf(row), month), reference),
    )

    const payments = await findMonthPaymentsFor(
      scope,
      due.map((row) => row.enrollmentId),
      month,
    )

    return success(
      due.map((row) => toDueToday(row, month, payments.get(row.enrollmentId) ?? [])),
    )
  })
}

function toDueToday(
  row: DueCandidateRow,
  month: Date,
  payments: readonly { amount: number; reversedAt: Date | null }[],
): DueToday {
  const amount = amountInForce(amountStateOf(row), month)

  return {
    enrollmentId: row.enrollmentId,
    studentId: row.studentId,
    studentName: row.studentName,
    className: row.className,
    amount,
    settled: settlementOf(payments, amount) === 'SETTLED',
    // Só o booleano atravessa para a interface. O telefone fica no servidor.
    hasContact:
      recipientOf({
        name: row.studentName,
        phone: row.studentPhone,
        guardianName: row.guardianName,
        guardianPhone: row.guardianPhone,
      }) !== null,
  }
}

// =============================================================================
// Relatório do período — US-17
// =============================================================================

export interface ClassRevenue {
  readonly classId: string
  readonly className: string
  readonly amount: number
}

export interface PeriodReport {
  readonly income: number
  readonly spent: number
  readonly result: number
  readonly backdated: number
  readonly byClass: readonly ClassRevenue[]
}

/**
 * Resultado e receita por turma no período.
 *
 * ⚠️ A receita usa `revenueInPeriod`, que atribui cada pagamento pelo mês que
 * ele cobre (RN-156 a RN-158) — não pela data em que o dinheiro entrou.
 */
export async function periodReportAction(
  from: Date,
  to: Date,
): Promise<ActionResult<PeriodReport>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const [payments, expenses, classes, cutoff] = await Promise.all([
      findPaymentsForReport(scope, from, to),
      findExpensesForReport(scope, from, to),
      findClassesForReport(scope),
      findCutoffDate(),
    ])

    const income = revenueInPeriod(payments, from, to, cutoff)
    const spent = totalSpent(expenses)

    const totals = revenueByClass(
      payments,
      classes.map((item) => item.id),
      from,
      to,
      cutoff,
    )

    // A lista de turmas vem do banco para que turma sem receita apareça com
    // zero em vez de sumir.
    const byClass = classes.map((item) => ({
      classId: item.id,
      className: item.name,
      amount: totals.get(item.id) ?? 0,
    }))

    return success({
      income,
      spent,
      result: periodResult(income, spent),
      backdated: backdatedRevenue(payments, from, to, cutoff),
      byClass,
    })
  })
}

/** Comparação com o período anterior — RN-164. */
export async function comparePeriodAction(
  currentFrom: Date,
  currentTo: Date,
  previousFrom: Date,
  previousTo: Date,
): Promise<ActionResult<PeriodComparison>> {
  return handleAction(async () => {
    const [current, previous] = await Promise.all([
      periodReportAction(currentFrom, currentTo),
      periodReportAction(previousFrom, previousTo),
    ])

    if (!current.ok) return current
    if (!previous.ok) return previous

    return success(
      comparePeriods(
        { income: current.data.income, spent: current.data.spent, result: current.data.result },
        {
          income: previous.data.income,
          spent: previous.data.spent,
          result: previous.data.result,
        },
      ),
    )
  })
}

// =============================================================================
// Inadimplência — US-18
// =============================================================================

export interface DelinquentEntry {
  readonly enrollmentId: string
  readonly studentId: string
  readonly studentName: string
  readonly className: string
  readonly pending: readonly PendingMonth[]
}

/**
 * Quem está devendo, e de qual mês.
 *
 * Percorre matrículas **inclusive encerradas**: uma encerrada em março pode ter
 * deixado fevereiro em aberto, e a dívida não some porque o aluno saiu.
 */
export async function delinquencyAction(
  reference: Date,
): Promise<ActionResult<DelinquentEntry[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const [enrollments, cutoff] = await Promise.all([
      findEnrollmentsForDelinquency(scope),
      findCutoffDate(),
    ])

    const entries: DelinquentEntry[] = []

    for (const enrollment of enrollments) {
      const payments = await findPaymentsByMonth(scope, enrollment.enrollmentId)

      const pending = pendingMonths(
        enrollment,
        payments,
        (month) => amountInForce(amountStateOf(enrollment), month),
        cutoff,
        reference,
      )

      if (pending.length === 0) continue

      entries.push({
        enrollmentId: enrollment.enrollmentId,
        studentId: enrollment.studentId,
        studentName: enrollment.studentName,
        className: enrollment.className,
        pending: sortByOldest(pending) as readonly PendingMonth[],
      })
    }

    // Quem deve há mais tempo aparece primeiro: é onde o dono precisa agir.
    return success(
      entries.sort(
        (a, b) =>
          (a.pending[0]?.month.getTime() ?? 0) - (b.pending[0]?.month.getTime() ?? 0),
      ),
    )
  })
}

// =============================================================================
// Isentos — US-17
// =============================================================================

export interface ExemptStudent {
  readonly studentName: string
  readonly className: string
}

/**
 * Alunos isentos no mês — RN-165.
 *
 * Devolve contagem e lista. **Não devolve "quanto deixou de arrecadar"**
 * (RN-166): esse número pressupõe que o aluno pagaria se não fosse isento, o
 * que muitas vezes é falso — sem a bolsa, ele não estaria na escola.
 */
export async function exemptStudentsAction(
  month: Date,
): Promise<ActionResult<{ total: number; students: ExemptStudent[] }>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const enrollments = await findEnrollmentsForDelinquency(scope)
    const reference = startOfMonth(month)

    const candidates = enrollments
      .filter((row) => row.active)
      .map((row) => ({
        studentName: row.studentName,
        className: row.className,
        amountInForce: amountInForce(amountStateOf(row), reference),
      }))

    const result = countExempt(candidates)

    return success({
      total: result.total,
      students: result.students.map((item) => ({
        studentName: item.studentName,
        className: item.className,
      })),
    })
  })
}
