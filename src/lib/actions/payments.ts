'use server'

/**
 * =============================================================================
 * AÇÕES DE PAGAMENTO — US-06, US-11, US-14
 * =============================================================================
 *
 * ⚠️ A ação mais crítica do sistema em consequência. Um erro aqui não produz
 * uma tela confusa: produz um número errado num relatório que o cliente
 * confere.
 *
 * Os dois avisos — mês já quitado e mês anterior à data de corte — voltam como
 * **sucesso** com carga informativa, nunca como falha. Mesmo padrão da RN-83
 * na matrícula: nada deu errado, o dono precisa decidir.
 *
 * Devolver como falha faria a interface tratar aviso como erro, e o caminho
 * natural do desenvolvedor seguinte seria bloquear — quebrando o complemento
 * de pagamento parcial e o acerto de pendência antiga.
 * =============================================================================
 */

import { revalidatePath } from 'next/cache'

import { requireOwner } from '../auth'
import {
  createPayment,
  findPaymentById,
  findPaymentsByMonth,
  findPaymentsOfEnrollment,
  findPaymentsOfMonth,
  findPaymentsOfStudent,
  findTypedPaymentsOfEnrollment,
  reversePayment,
  type PaymentDetail,
} from '../db/payments'
import { findEnrollmentById, findEnrollmentsOfStudent } from '../db/enrollments'
import { findCutoffDate } from '../db/cutoff'
import { recordChangeEvent } from '../db/audit'
import { amountInForce } from '../domain/enrollment'
import { parseCents } from '../domain/money'
import {
  firstOpenMonth,
  hasEnrollmentFee,
  isBeforeCutoff,
  monthKey,
  remainingFor,
  settlementOf,
  startOfMonth,
  type Settlement,
} from '../domain/payment'
import { failure, handleAction, success, type ActionResult } from '../infra/error'
import { paymentSchema, reversePaymentSchema } from '../schemas/payment'
import { readActiveBranchCookie } from './branches'

// =============================================================================
// Avisos devolvidos como sucesso
// =============================================================================

/** Mês de referência já quitado (RN-118). */
export interface SettledWarning {
  readonly kind: 'ALREADY_SETTLED'
  readonly referenceMonth: Date
  readonly alreadyReceived: number
  readonly amountInForce: number
}

/** Mês de referência anterior à data de corte (RN-135). */
export interface CutoffWarning {
  readonly kind: 'BEFORE_CUTOFF'
  readonly referenceMonth: Date
  readonly cutoffDate: Date
}

export type PaymentOutcome = { readonly id: string } | SettledWarning | CutoffWarning

/**
 * Registra um pagamento — a operação central da unidade.
 *
 * Ordem das verificações, cada uma antes da seguinte:
 *   1. matrícula existe e é da filial   (RN-137)
 *   2. taxa já registrada               (RN-114)  <- impede
 *   3. anterior à data de corte         (RN-135)  <- avisa
 *   4. mês já quitado                   (RN-118)  <- avisa
 *
 * A ordem é deliberada. A verificação que **impede** vem antes das que
 * **avisam**: não faz sentido perguntar ao dono se quer confirmar um
 * lançamento que será recusado de qualquer forma.
 *
 * E o aviso de corte vem antes do de quitação porque é o mais estrutural — se
 * o mês nem deveria estar no sistema, discutir se está quitado é secundário.
 */
export async function recordPaymentAction(
  formData: FormData,
): Promise<ActionResult<PaymentOutcome>> {
  // Genérico explícito: sem ele, o compilador infere `T` do primeiro `success`
  // e recusa os outros dois ramos da união.
  return handleAction<PaymentOutcome>(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const rawMonth = formData.get('referenceMonth')
    const rawNote = String(formData.get('note') ?? '').trim()

    // ⚠️ O valor chega como TEXTO no formato brasileiro — "180,00" — porque é
    // isso que o `AmountField` envia. `z.coerce.number()` produziria NaN.
    //
    // `parseCents` devolve `null` em entrada irreconhecível, **nunca zero**
    // (RN-39, RN-105): num sistema onde zero é isenção legítima, converter um
    // erro de digitação em zero registraria uma isenção que ninguém pediu.
    const amount = parseCents(String(formData.get('amount') ?? ''))
    if (amount === null) {
      return failure('O valor recebido não é um número válido.')
    }

    const parsed = paymentSchema.safeParse({
      enrollmentId: formData.get('enrollmentId'),
      type: formData.get('type'),
      amount,
      paidAt: formData.get('paidAt'),
      method: formData.get('method'),
      referenceMonth:
        rawMonth === null || String(rawMonth).trim() === '' ? undefined : rawMonth,
      note: rawNote === '' ? undefined : rawNote,
      confirmSettled: formData.get('confirmSettled') === 'true',
      confirmBeforeCutoff: formData.get('confirmBeforeCutoff') === 'true',
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    const input = parsed.data

    // ---- 1. Matrícula da filial (RN-137) -------------------------------
    // `findEnrollmentById` já filtra pelo escopo: null significa "de outra
    // filial ou inexistente", e a resposta é a mesma para os dois casos.
    const enrollment = await findEnrollmentById(scope, input.enrollmentId)
    if (enrollment === null) return failure('Matrícula não encontrada.')

    // ---- 2. Taxa já registrada (RN-114) — IMPEDE ------------------------
    if (input.type === 'ENROLLMENT_FEE') {
      const existing = await findTypedPaymentsOfEnrollment(scope, input.enrollmentId)

      if (hasEnrollmentFee(existing)) {
        return failure('A taxa de matrícula deste aluno já foi registrada.')
      }
    }

    // As duas verificações seguintes só se aplicam a mensalidade: a taxa não
    // tem mês de referência.
    if (input.type === 'MONTHLY_FEE' && input.referenceMonth !== undefined) {
      const month = startOfMonth(input.referenceMonth)

      // ---- 3. Anterior à data de corte (RN-135) — AVISA ----------------
      if (!input.confirmBeforeCutoff) {
        const cutoff = await findCutoffDate()

        // Sem data de corte registrada — homologação, ou antes da entrada em
        // produção — não há aviso a dar, e o lançamento segue.
        if (cutoff !== null && isBeforeCutoff(month, cutoff)) {
          return success<CutoffWarning>({
            kind: 'BEFORE_CUTOFF',
            referenceMonth: month,
            cutoffDate: cutoff,
          })
        }
      }

      // ---- 4. Mês já quitado (RN-118) — AVISA --------------------------
      if (!input.confirmSettled) {
        const existing = await findPaymentsOfMonth(scope, input.enrollmentId, month)
        const inForce = amountInForce(enrollment, month)

        // ⚠️ Avisa APENAS quando quitado. Com pagamento parcial aceito
        // (Q1=A), o complemento é rotina — avisar nele transformaria o aviso
        // em ruído, e o dono aprenderia a confirmar sem ler.
        if (settlementOf(existing, inForce) === 'SETTLED') {
          return success<SettledWarning>({
            kind: 'ALREADY_SETTLED',
            referenceMonth: month,
            alreadyReceived: existing
              .filter((payment) => payment.reversedAt === null)
              .reduce((total, payment) => total + payment.amount, 0),
            amountInForce: inForce,
          })
        }
      }
    }

    const created = await createPayment(scope, {
      enrollmentId: input.enrollmentId,
      type: input.type,
      amount: input.amount,
      paidAt: input.paidAt,
      method: input.method,
      referenceMonth: input.referenceMonth,
      note: input.note,
    })

    await recordChangeEvent({
      action: 'CREATE',
      actorId: user.id,
      target: 'PAYMENT',
      targetId: created.id,
      branchId: scope.active,
      // Q7=C: financeiro é dado crítico — registra valores.
      newValue: {
        enrollmentId: input.enrollmentId,
        type: input.type,
        amount: input.amount,
        method: input.method,
      },
    })

    revalidatePath('/')
    revalidatePath(`/students/${enrollment.studentId}`)
    revalidatePath(`/classes/${enrollment.classId}`)
    return success(created)
  })
}

/**
 * Estorna um pagamento — RN-120.
 *
 * ⚠️ **Não existe ação de exclusão de pagamento.** A ausência é a regra, e o
 * repositório também não a oferece.
 *
 * O lançamento permanece visível, marcado, com o motivo. O relatório de março
 * continua igual e a correção aparece como um evento datado.
 */
export async function reversePaymentAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = reversePaymentSchema.safeParse({
      paymentId: formData.get('paymentId'),
      reason: formData.get('reason'),
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Explique o motivo do estorno.')
    }

    const payment = await findPaymentById(scope, parsed.data.paymentId)
    if (payment === null) return failure('Pagamento não encontrado.')

    if (payment.reversedAt !== null) {
      return failure('Este pagamento já foi estornado.')
    }

    await reversePayment(scope, parsed.data.paymentId, parsed.data.reason, new Date())

    await recordChangeEvent({
      // Ação própria, não UPDATE: "estornou" e "alterou" respondem a perguntas
      // diferentes seis meses depois.
      action: 'REVERSE',
      actorId: user.id,
      target: 'PAYMENT',
      targetId: parsed.data.paymentId,
      branchId: scope.active,
      previousValue: { amount: payment.amount },
      newValue: { reversalReason: parsed.data.reason },
    })

    revalidatePath('/')
    revalidatePath(`/students/${payment.studentId}`)
    return success()
  })
}

// =============================================================================
// Leitura
// =============================================================================

/** Situação de uma matrícula num mês — derivada, nunca lida (RN-110). */
export interface MonthSettlement {
  readonly month: Date
  readonly settlement: Settlement
  readonly remaining: number
  readonly amountInForce: number
}

/**
 * Situação de cada mês de uma matrícula.
 *
 * ⚠️ Cada mês é avaliado com o valor em vigor **naquele mês**, obtido com
 * `amountInForce(matrícula, primeiro dia do mês)`.
 *
 * Usar um único valor para todos os meses é o erro mais caro desta unidade: se
 * a mensalidade subiu em abril, março passaria a constar como parcial para
 * sempre, e a família seria cobrada de uma diferença que nunca existiu.
 */
export async function monthlySettlementAction(
  enrollmentId: string,
  until: Date,
): Promise<ActionResult<MonthSettlement[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const enrollment = await findEnrollmentById(scope, enrollmentId)
    if (enrollment === null) return failure('Matrícula não encontrada.')

    const byMonth = await findPaymentsByMonth(scope, enrollmentId)
    const end = enrollment.endedAt ?? until

    const result: MonthSettlement[] = []
    const cursor = startOfMonth(enrollment.startedAt)
    const last = startOfMonth(end)

    while (cursor.getTime() <= last.getTime()) {
      const month = new Date(cursor)
      const payments = byMonth.get(monthKey(month)) ?? []
      const inForce = amountInForce(enrollment, month)

      result.push({
        month,
        settlement: settlementOf(payments, inForce),
        remaining: remainingFor(payments, inForce),
        amountInForce: inForce,
      })

      cursor.setUTCMonth(cursor.getUTCMonth() + 1)
    }

    return success(result)
  })
}

/** Primeiro mês em aberto — alimenta a sugestão do lançamento rápido (Q2=B). */
export async function firstOpenMonthAction(
  enrollmentId: string,
  reference: Date,
): Promise<ActionResult<Date | null>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const enrollment = await findEnrollmentById(scope, enrollmentId)
    if (enrollment === null) return failure('Matrícula não encontrada.')

    const byMonth = await findPaymentsByMonth(scope, enrollmentId)

    return success(
      firstOpenMonth(enrollment.startedAt, reference, byMonth, (month) =>
        amountInForce(enrollment, month),
      ),
    )
  })
}

export async function listStudentPaymentsAction(
  studentId: string,
): Promise<ActionResult<PaymentDetail[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)
    return success(await findPaymentsOfStudent(scope, studentId))
  })
}

export async function listEnrollmentPaymentsAction(
  enrollmentId: string,
): Promise<ActionResult<PaymentDetail[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)
    return success(await findPaymentsOfEnrollment(scope, enrollmentId))
  })
}

/** Matrículas do aluno, para a escolha no lançamento (US-14, cenário 6). */
export async function enrollmentsForPaymentAction(
  studentId: string,
): Promise<ActionResult<{ id: string; className: string; schedule: string }[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const enrollments = await findEnrollmentsOfStudent(scope, studentId)

    return success(
      enrollments
        .filter((enrollment) => enrollment.active)
        .map((enrollment) => ({
          id: enrollment.id,
          className: enrollment.className,
          schedule: enrollment.schedule,
        })),
    )
  })
}
