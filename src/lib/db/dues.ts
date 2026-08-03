/**
 * Repositório de vencimentos — US-16.
 *
 * ⚠️ Toda consulta recebe `BranchScope` (INV-08).
 *
 * ⚠️ **Esta é a única consulta do sistema que carrega telefone.** Ela existe
 * para montar o link de cobrança, e o dado sai do banco apenas aqui. Nenhuma
 * lista, nenhum relatório e nenhuma outra tela o recebe.
 *
 * O filtro de vencimento **não** acontece aqui: a consulta traz as matrículas
 * ativas e a decisão fica em `isDueOn`, na camada de domínio. O motivo é o
 * valor em vigor — ele depende de `amountInForce`, que é derivação com data de
 * referência, e o banco não sabe calcular isso (RN-110, D-22).
 */

import type { BranchScope } from '../domain/branch'
import type { Cents } from '../domain/money'
import { prisma } from './client'

export interface DueCandidateRow {
  readonly enrollmentId: string
  readonly studentId: string
  readonly studentName: string
  readonly studentPhone: string | null
  readonly guardianName: string | null
  readonly guardianPhone: string | null
  readonly classId: string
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
 * Matrículas ativas da filial, com o necessário para decidir vencimento e
 * montar a cobrança.
 *
 * Uma consulta só: buscar aluno e turma por matrícula produziria duas idas ao
 * banco por linha, e esta é a primeira coisa que carrega na tela inicial.
 */
export async function findActiveEnrollmentsForDues(
  scope: BranchScope,
): Promise<DueCandidateRow[]> {
  const rows = await prisma.enrollment.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      active: true,
      // Turma inativa não gera cobrança: o aluno não está treinando.
      class: { active: true },
      student: { active: true },
    },
    orderBy: { student: { name: 'asc' } },
    select: {
      id: true,
      studentId: true,
      classId: true,
      dueDay: true,
      active: true,
      startedAt: true,
      endedAt: true,
      monthlyAmount: true,
      nextAmount: true,
      nextAmountEffectiveFrom: true,
      student: {
        select: {
          name: true,
          phone: true,
          guardianName: true,
          guardianPhone: true,
        },
      },
      class: { select: { name: true } },
    },
  })

  return rows.map((row) => ({
    enrollmentId: row.id,
    studentId: row.studentId,
    studentName: row.student.name,
    studentPhone: row.student.phone,
    guardianName: row.student.guardianName,
    guardianPhone: row.student.guardianPhone,
    classId: row.classId,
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

/**
 * Pagamentos de um conjunto de matrículas num mês, para saber quem já quitou.
 *
 * Recebe a lista de identificadores em vez de consultar matrícula a matrícula:
 * a tela inicial mostra todos os vencimentos do dia, e uma consulta por linha
 * seria uma ida ao banco por aluno.
 */
export async function findMonthPaymentsFor(
  scope: BranchScope,
  enrollmentIds: readonly string[],
  referenceMonth: Date,
): Promise<ReadonlyMap<string, { amount: Cents; reversedAt: Date | null }[]>> {
  if (enrollmentIds.length === 0) return new Map()

  const rows = await prisma.payment.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      enrollmentId: { in: [...enrollmentIds] },
      type: 'MONTHLY_FEE',
      referenceMonth,
    },
    select: { enrollmentId: true, amount: true, reversedAt: true },
  })

  const grouped = new Map<string, { amount: Cents; reversedAt: Date | null }[]>()

  for (const row of rows) {
    const bucket = grouped.get(row.enrollmentId) ?? []
    bucket.push({ amount: row.amount, reversedAt: row.reversedAt })
    grouped.set(row.enrollmentId, bucket)
  }

  return grouped
}
