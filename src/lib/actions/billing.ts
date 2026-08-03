'use server'

/**
 * =============================================================================
 * AÇÕES DE COBRANÇA — US-16
 * =============================================================================
 *
 * ⚠️ **O sistema não envia nada.** Ele monta um link `wa.me` e devolve.
 * Quem envia é o dono, no WhatsApp dele.
 *
 * Por isso nada é gravado como "enviado" (RN-155): ele pode fechar o
 * aplicativo sem enviar, e o sistema não tem como saber. Um registro que mente
 * é pior que ausência de registro.
 *
 * O que fica registrado é o **acionamento** — quem pediu o link e quando.
 * =============================================================================
 */

import { revalidatePath } from 'next/cache'

import { requireOwner } from '../auth'
import { findTemplate, saveTemplate } from '../db/billing'
import { findEnrollmentById } from '../db/enrollments'
import { findStudentById } from '../db/students'
import { findCutoffDate } from '../db/cutoff'
import { recordChangeEvent } from '../db/audit'
import {
  DEFAULT_BILLING_MESSAGE,
  buildWhatsAppLink,
  recipientOf,
  renderTemplate,
  resolveDueDate,
  type RecipientKind,
} from '../domain/billing'
import { amountInForce } from '../domain/enrollment'
import { startOfMonth } from '../domain/payment'
import { failure, handleAction, success, type ActionResult } from '../infra/error'
import { billingLinkSchema, billingTemplateSchema } from '../schemas/billing'
import { readActiveBranchCookie } from './branches'

const MONTH_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  timeZone: 'UTC',
})

// =============================================================================
// Texto da cobrança
// =============================================================================

/**
 * Lê o texto da filial ativa.
 *
 * Devolve o padrão quando a filial ainda não tem registro — possível numa
 * filial criada depois da semente. Melhor entregar texto útil que tela vazia.
 */
export async function getBillingTemplateAction(): Promise<ActionResult<string>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const template = await findTemplate(scope)
    return success(template?.body ?? DEFAULT_BILLING_MESSAGE)
  })
}

export async function saveBillingTemplateAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = billingTemplateSchema.safeParse({ body: formData.get('body') })
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique a mensagem.')
    }

    await saveTemplate(scope, parsed.data.body, user.id)

    // Sem valores em auditoria: o texto pode conter o nome da escola e é
    // longo. O que importa é quem mudou e quando.
    await recordChangeEvent({
      action: 'UPDATE',
      actorId: user.id,
      target: 'BRANCH',
      targetId: scope.active,
      branchId: scope.active,
    })

    revalidatePath('/settings/billing-message')
    return success()
  })
}

/**
 * Devolve o texto padrão — RN-146.
 *
 * Existe porque quem apaga tudo e não sabe o que escrever fica travado. Um
 * toque devolve o ponto de partida.
 *
 * ⚠️ Não grava: devolve o texto para o campo. O dono ainda precisa salvar,
 * e assim ele vê o que vai gravar antes de gravar.
 */
export async function defaultBillingTemplateAction(): Promise<ActionResult<string>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    await requireOwner(branch)

    return success(DEFAULT_BILLING_MESSAGE)
  })
}

// =============================================================================
// Link de cobrança
// =============================================================================

export interface BillingLink {
  readonly url: string
  readonly recipientKind: RecipientKind
  readonly recipientName: string
  readonly message: string
}

/** Quando não há contato, a interface leva à ficha do aluno (RN-152). */
export interface MissingContact {
  readonly kind: 'NO_CONTACT'
  readonly studentId: string
  readonly studentName: string
}

export type BillingOutcome = BillingLink | MissingContact

/**
 * Monta o link de cobrança de uma matrícula.
 *
 * ⚠️ O link é montado **no servidor**. O telefone do responsável é dado
 * pessoal e não precisa estar no HTML de uma lista que o navegador guarda.
 *
 * A ausência de contato volta como **sucesso** com carga informativa, não como
 * falha: não deu erro nenhum, falta um dado que o dono pode cadastrar em um
 * toque.
 */
export async function billingLinkAction(
  formData: FormData,
): Promise<ActionResult<BillingOutcome>> {
  return handleAction<BillingOutcome>(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = billingLinkSchema.safeParse({
      enrollmentId: formData.get('enrollmentId'),
      referenceMonth: formData.get('referenceMonth'),
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Não foi possível montar o aviso.')
    }

    const enrollment = await findEnrollmentById(scope, parsed.data.enrollmentId)
    if (enrollment === null) return failure('Matrícula não encontrada.')

    const student = await findStudentById(scope, enrollment.studentId)
    if (student === null) return failure('Aluno não encontrado.')

    // ⚠️ A idade não entra na decisão. Ver o comentário em `recipientOf`.
    const recipient = recipientOf(student)

    if (recipient === null) {
      return success<MissingContact>({
        kind: 'NO_CONTACT',
        studentId: student.id,
        studentName: student.name,
      })
    }

    const month = startOfMonth(parsed.data.referenceMonth)
    const template = await findTemplate(scope)

    const message = renderTemplate(template?.body ?? DEFAULT_BILLING_MESSAGE, {
      aluno: student.name,
      // O valor é o vigente NAQUELE mês, não o de hoje (RN-110).
      valor: amountInForce(enrollment, month),
      vencimento: resolveDueDate(month, enrollment.dueDay),
      turma: enrollment.className,
      mes: MONTH_FORMATTER.format(month),
    })

    // RN-155: registra o acionamento, nunca o envio.
    await recordChangeEvent({
      action: 'UPDATE',
      actorId: user.id,
      target: 'ENROLLMENT',
      targetId: enrollment.id,
      branchId: scope.active,
      newValue: { billingReminderRequested: true },
    })

    return success<BillingLink>({
      url: buildWhatsAppLink(recipient.phone, message),
      recipientKind: recipient.kind,
      recipientName: recipient.name,
      message,
    })
  })
}

/** Data de corte, para as telas que precisam avisar sobre retroativos. */
export async function cutoffDateAction(): Promise<ActionResult<Date | null>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    await requireOwner(branch)
    return success(await findCutoffDate())
  })
}
