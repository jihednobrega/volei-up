/**
 * Repositório de relatórios — US-17, US-18.
 *
 * ⚠️ Toda consulta recebe `BranchScope` (INV-08).
 *
 * ⚠️ **Nenhuma consulta aqui filtra por período.** Elas trazem os pagamentos
 * de uma faixa ampla, e o recorte acontece em `belongsToPeriod`, na camada de
 * domínio.
 *
 * O motivo é a atribuição: um pagamento referente a abril pode ter sido pago
 * em maio, e um referente a janeiro conta em março por causa da data de corte
 * (RN-156 a RN-158). Filtrar no banco por `paidAt` ou por `referenceMonth`
 * traria o conjunto errado nos dois casos — a regra de atribuição não é
 * expressável em cláusula `where`.
 *
 * ⚠️ **Nenhuma consulta aqui traz telefone.** Relatório não precisa de
 * contato; só a lista de vencimentos precisa, e ela vive em `dues.ts`.
 */

import type { BranchScope } from '../domain/branch'
import type { Cents } from '../domain/money'
import { prisma } from './client'

export interface ReportPaymentRow {
  readonly type: 'MONTHLY_FEE' | 'ENROLLMENT_FEE'
  readonly amount: Cents
  readonly paidAt: Date
  readonly referenceMonth: Date | null
  readonly reversedAt: Date | null
  readonly classId: string
  readonly className: string
  readonly studentName: string
}

/**
 * Pagamentos numa faixa ampla, para atribuição em memória.
 *
 * A faixa usa `paidAt` porque todo pagamento tem essa data — mas é uma faixa
 * **generosa**, alargada para trás e para frente do período pedido, para não
 * perder o que foi pago fora do mês que cobre.
 */
export async function findPaymentsForReport(
  scope: BranchScope,
  from: Date,
  to: Date,
): Promise<ReportPaymentRow[]> {
  const rows = await prisma.payment.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      paidAt: { gte: widen(from, -12), lte: widen(to, 12) },
    },
    select: {
      type: true,
      amount: true,
      paidAt: true,
      referenceMonth: true,
      reversedAt: true,
      enrollment: {
        select: {
          classId: true,
          class: { select: { name: true } },
          student: { select: { name: true } },
        },
      },
    },
  })

  return rows.map((row) => ({
    type: row.type,
    amount: row.amount,
    paidAt: row.paidAt,
    referenceMonth: row.referenceMonth,
    reversedAt: row.reversedAt,
    classId: row.enrollment.classId,
    className: row.enrollment.class.name,
    studentName: row.enrollment.student.name,
  }))
}

export interface ReportExpenseRow {
  readonly amount: Cents
  readonly categoryId: string
  readonly categoryName: string
  readonly spentAt: Date
}

/**
 * Despesas do período.
 *
 * ⚠️ Aqui o filtro **é** no banco, e a assimetria é correta: a despesa é
 * atribuída pela data em que o dinheiro saiu (RN-162), sem regra de
 * competência. Não há o que derivar.
 */
export async function findExpensesForReport(
  scope: BranchScope,
  from: Date,
  to: Date,
): Promise<ReportExpenseRow[]> {
  const rows = await prisma.expense.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      spentAt: { gte: from, lte: to },
    },
    select: {
      amount: true,
      categoryId: true,
      spentAt: true,
      category: { select: { name: true } },
    },
  })

  return rows.map((row) => ({
    amount: row.amount,
    categoryId: row.categoryId,
    categoryName: row.category.name,
    spentAt: row.spentAt,
  }))
}

export interface ReportClassRow {
  readonly id: string
  readonly name: string
}

/**
 * Turmas ativas da filial.
 *
 * Alimenta a lista de turmas do relatório para que **turma sem receita apareça
 * com zero** em vez de sumir. Sumir faria o dono achar que a turma deixou de
 * existir; zero é informação — ninguém pagou.
 */
export function findClassesForReport(scope: BranchScope): Promise<ReportClassRow[]> {
  return prisma.class.findMany({
    where: { branchId: { in: [...scope.allowed] }, active: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  })
}

export interface DelinquencyRow {
  readonly enrollmentId: string
  readonly studentId: string
  readonly studentName: string
  readonly className: string
  readonly dueDay: number
  readonly active: boolean
  readonly startedAt: Date
  readonly endedAt: Date | null
  readonly monthlyAmount: Cents
  readonly nextAmount: Cents | null
  readonly nextAmountEffectiveFrom: Date | null
}

/**
 * Matrículas candidatas a inadimplência.
 *
 * Inclui **encerradas**: uma matrícula encerrada em março pode ter deixado
 * fevereiro em aberto, e essa dívida não some porque o aluno saiu.
 *
 * ⚠️ Sem telefone na projeção. A cobrança acontece pela lista de vencimentos,
 * não daqui.
 */
export async function findEnrollmentsForDelinquency(
  scope: BranchScope,
): Promise<DelinquencyRow[]> {
  const rows = await prisma.enrollment.findMany({
    where: { branchId: { in: [...scope.allowed] } },
    orderBy: { student: { name: 'asc' } },
    select: {
      id: true,
      studentId: true,
      dueDay: true,
      active: true,
      startedAt: true,
      endedAt: true,
      monthlyAmount: true,
      nextAmount: true,
      nextAmountEffectiveFrom: true,
      student: { select: { name: true } },
      class: { select: { name: true } },
    },
  })

  return rows.map((row) => ({
    enrollmentId: row.id,
    studentId: row.studentId,
    studentName: row.student.name,
    className: row.class.name,
    dueDay: row.dueDay,
    active: row.active,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
    monthlyAmount: row.monthlyAmount,
    nextAmount: row.nextAmount,
    nextAmountEffectiveFrom: row.nextAmountEffectiveFrom,
  }))
}

/** Alarga a faixa em meses, para não perder pagamento fora do mês que cobre. */
function widen(date: Date, months: number): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1, 0, 0, 0, 0),
  )
}
