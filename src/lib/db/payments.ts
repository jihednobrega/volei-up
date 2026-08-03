/**
 * Repositório de pagamentos — US-06, US-11, US-14.
 *
 * ⚠️ Toda consulta recebe `BranchScope` (INV-08). O tipo não tem construtor
 * público — só as guardas o produzem —, então uma consulta sem escopo não
 * compila.
 *
 * ⚠️ **Nenhuma consulta aqui devolve situação de pagamento.** Elas devolvem
 * pagamentos; a situação é derivada por `settlementOf` na camada de domínio
 * (RN-110). Uma consulta que "já viesse com o status pronto" reintroduziria o
 * campo que o esquema deliberadamente não tem.
 */

import type { PaymentMethod, PaymentType } from '@prisma/client'
import type { BranchScope } from '../domain/branch'
import type { Cents } from '../domain/money'
import { monthKey, startOfMonth } from '../domain/payment'
import { prisma } from './client'

export interface PaymentInput {
  readonly enrollmentId: string
  readonly type: PaymentType
  readonly amount: Cents
  readonly paidAt: Date
  readonly method: PaymentMethod
  readonly referenceMonth?: Date | undefined
  readonly note?: string | undefined
}

export interface PaymentDetail {
  readonly id: string
  readonly enrollmentId: string
  readonly studentId: string
  readonly studentName: string
  readonly classId: string
  readonly className: string
  readonly type: PaymentType
  readonly amount: Cents
  readonly paidAt: Date
  readonly method: PaymentMethod
  readonly referenceMonth: Date | null
  readonly reversedAt: Date | null
  readonly reversalReason: string | null
  readonly note: string | null
}

const DETAIL_SELECT = {
  id: true,
  enrollmentId: true,
  type: true,
  amount: true,
  paidAt: true,
  method: true,
  referenceMonth: true,
  reversedAt: true,
  reversalReason: true,
  note: true,
  enrollment: {
    select: {
      studentId: true,
      classId: true,
      student: { select: { name: true } },
      class: { select: { name: true } },
    },
  },
} as const

type PaymentRow = {
  id: string
  enrollmentId: string
  type: PaymentType
  amount: number
  paidAt: Date
  method: PaymentMethod
  referenceMonth: Date | null
  reversedAt: Date | null
  reversalReason: string | null
  note: string | null
  enrollment: {
    studentId: string
    classId: string
    student: { name: string }
    class: { name: string }
  }
}

function toDetail(row: PaymentRow): PaymentDetail {
  return {
    id: row.id,
    enrollmentId: row.enrollmentId,
    studentId: row.enrollment.studentId,
    studentName: row.enrollment.student.name,
    classId: row.enrollment.classId,
    className: row.enrollment.class.name,
    type: row.type,
    amount: row.amount,
    paidAt: row.paidAt,
    method: row.method,
    referenceMonth: row.referenceMonth,
    reversedAt: row.reversedAt,
    reversalReason: row.reversalReason,
    note: row.note,
  }
}

// =============================================================================
// Escrita
// =============================================================================

export async function createPayment(
  scope: BranchScope,
  data: PaymentInput,
): Promise<{ id: string }> {
  return prisma.payment.create({
    data: {
      branchId: scope.active,
      enrollmentId: data.enrollmentId,
      type: data.type,
      amount: data.amount,
      paidAt: data.paidAt,
      method: data.method,
      // Normalizado para o primeiro dia do mês: gravar dia 17 faria dois
      // pagamentos do mesmo mês parecerem meses diferentes na agregação.
      referenceMonth:
        data.referenceMonth === undefined ? null : startOfMonth(data.referenceMonth),
      note: data.note ?? null,
    },
    select: { id: true },
  })
}

/**
 * Estorna um pagamento — RN-120.
 *
 * ⚠️ **Não existe `deletePayment` neste módulo, e a ausência é a regra.**
 *
 * Excluir faria o relatório de março mudar em abril, e ninguém conseguiria
 * explicar por quê. É o mesmo princípio da RN-61, que impede excluir aluno com
 * histórico financeiro: um total que o cliente já conferiu não pode mudar
 * depois de conferido.
 *
 * O motivo é obrigatório na assinatura, não opcional. É ele que responde, seis
 * meses depois, à pergunta "por que este pagamento foi estornado" — sem ele o
 * registro preservado não explica nada.
 */
export async function reversePayment(
  scope: BranchScope,
  id: string,
  reason: string,
  reversedAt: Date,
): Promise<void> {
  await prisma.payment.updateMany({
    // `updateMany` com filtro de filial em vez de `update` por id: um id de
    // outra filial não altera nada, em vez de alterar o registro alheio.
    where: { id, branchId: { in: [...scope.allowed] }, reversedAt: null },
    data: { reversedAt, reversalReason: reason },
  })
}

// =============================================================================
// Leitura
// =============================================================================

export function findPaymentById(
  scope: BranchScope,
  id: string,
): Promise<PaymentDetail | null> {
  return prisma.payment
    .findFirst({
      where: { id, branchId: { in: [...scope.allowed] } },
      select: DETAIL_SELECT,
    })
    .then((row) => (row === null ? null : toDetail(row)))
}

/** Pagamentos de uma matrícula, do mais recente para o mais antigo. */
export async function findPaymentsOfEnrollment(
  scope: BranchScope,
  enrollmentId: string,
): Promise<PaymentDetail[]> {
  const rows = await prisma.payment.findMany({
    where: { enrollmentId, branchId: { in: [...scope.allowed] } },
    orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
    select: DETAIL_SELECT,
  })

  return rows.map(toDetail)
}

/**
 * Pagamentos de um aluno, em todas as matrículas — US-06.
 *
 * Inclui **matrículas encerradas**, por exigência da história: o dono precisa
 * responder sobre cobranças antigas, e o aluno pode ter trocado de turma.
 */
export async function findPaymentsOfStudent(
  scope: BranchScope,
  studentId: string,
): Promise<PaymentDetail[]> {
  const rows = await prisma.payment.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      enrollment: { studentId },
    },
    orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
    select: DETAIL_SELECT,
  })

  return rows.map(toDetail)
}

/**
 * Pagamentos de uma matrícula agrupados por mês de referência.
 *
 * Entrega no formato que `settlementOf` e `firstOpenMonth` consomem, evitando
 * uma consulta por mês — que numa matrícula de um ano seriam doze idas ao
 * banco para montar uma tela.
 *
 * A taxa de matrícula fica de fora: ela não cobre mês algum (RN-116), e
 * incluí-la quitaria uma mensalidade que ninguém pagou.
 */
export async function findPaymentsByMonth(
  scope: BranchScope,
  enrollmentId: string,
): Promise<ReadonlyMap<string, { amount: Cents; reversedAt: Date | null }[]>> {
  const rows = await prisma.payment.findMany({
    where: {
      enrollmentId,
      branchId: { in: [...scope.allowed] },
      type: 'MONTHLY_FEE',
      referenceMonth: { not: null },
    },
    select: { amount: true, reversedAt: true, referenceMonth: true },
  })

  const grouped = new Map<string, { amount: Cents; reversedAt: Date | null }[]>()

  for (const row of rows) {
    if (row.referenceMonth === null) continue

    const key = monthKey(row.referenceMonth)
    const bucket = grouped.get(key) ?? []
    bucket.push({ amount: row.amount, reversedAt: row.reversedAt })
    grouped.set(key, bucket)
  }

  return grouped
}

/** Pagamentos de um mês específico, para a verificação da RN-118. */
export async function findPaymentsOfMonth(
  scope: BranchScope,
  enrollmentId: string,
  referenceMonth: Date,
): Promise<{ amount: Cents; reversedAt: Date | null }[]> {
  return prisma.payment.findMany({
    where: {
      enrollmentId,
      branchId: { in: [...scope.allowed] },
      type: 'MONTHLY_FEE',
      referenceMonth: startOfMonth(referenceMonth),
    },
    select: { amount: true, reversedAt: true },
  })
}

/** Pagamentos com tipo, para a verificação da taxa de matrícula (RN-114). */
export async function findTypedPaymentsOfEnrollment(
  scope: BranchScope,
  enrollmentId: string,
): Promise<{ amount: Cents; reversedAt: Date | null; type: PaymentType }[]> {
  return prisma.payment.findMany({
    where: { enrollmentId, branchId: { in: [...scope.allowed] } },
    select: { amount: true, reversedAt: true, type: true },
  })
}

/** Receita de um período, para o resultado e os relatórios da U4. */
export async function findPaymentsInPeriod(
  scope: BranchScope,
  from: Date,
  to: Date,
): Promise<{ amount: Cents; reversedAt: Date | null }[]> {
  return prisma.payment.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      paidAt: { gte: from, lte: to },
    },
    select: { amount: true, reversedAt: true },
  })
}

// =============================================================================
// Apoio ao lançamento rápido — US-14
// =============================================================================

export interface PayableStudentRow {
  readonly id: string
  readonly name: string
  readonly enrollments: readonly {
    readonly id: string
    readonly className: string
    readonly schedule: string
  }[]
}

/**
 * Alunos ativos com suas matrículas ativas, em **uma única consulta**.
 *
 * Buscar as matrículas aluno a aluno produziria uma ida ao banco por linha da
 * lista — e esta tela abre no 4G da quadra, com o pai do aluno esperando.
 */
export async function findPayableStudents(
  scope: BranchScope,
): Promise<PayableStudentRow[]> {
  const rows = await prisma.student.findMany({
    where: {
      branchId: { in: [...scope.allowed] },
      active: true,
      // Aluno sem matrícula ativa não tem o que pagar, e só ocuparia espaço
      // na lista que o dono percorre com pressa.
      enrollments: { some: { active: true } },
    },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      enrollments: {
        where: { active: true },
        select: { id: true, class: { select: { name: true, schedule: true } } },
      },
    },
  })

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    enrollments: row.enrollments.map((enrollment) => ({
      id: enrollment.id,
      className: enrollment.class.name,
      schedule: enrollment.class.schedule,
    })),
  }))
}

/**
 * Última forma de pagamento usada, para vir pré-selecionada.
 *
 * A escola tende a receber sempre do mesmo jeito; repetir a última escolha
 * economiza um toque no caminho de três.
 */
export async function findLastPaymentMethod(
  scope: BranchScope,
): Promise<PaymentMethod | null> {
  const last = await prisma.payment.findFirst({
    where: { branchId: { in: [...scope.allowed] } },
    orderBy: { createdAt: 'desc' },
    select: { method: true },
  })

  return last?.method ?? null
}
