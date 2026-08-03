'use server'

/**
 * Ações de matrícula — US-09, US-10, US-12.
 *
 * ⚠️ A ação mais importante do sistema. Ela materializa os três invariantes
 * centrais e é a que mais tem regras a verificar antes de gravar.
 */

import { revalidatePath } from 'next/cache'
import type { Weekday } from '@prisma/client'

import { requireOwner } from '../auth'
import { findClassById } from '../db/classes'
import { findStudentById } from '../db/students'
import {
  createEnrollment,
  endEnrollment,
  findEnrollmentById,
  findEnrollmentsOfClass,
  findEnrollmentsOfStudent,
  findOtherActiveEnrollments,
  hasActiveEnrollmentInClass,
  scheduleAmountChange,
  setEnrollmentDays,
  type EnrollmentDetail,
} from '../db/enrollments'
import { recordChangeEvent } from '../db/audit'
import {
  canEndOn,
  daysBelongToClass,
  findScheduleConflicts,
  nextEffectiveDate,
  suggestedAmount,
} from '../domain/enrollment'
import { parseCents } from '../domain/money'
import { failure, handleAction, success, type ActionResult } from '../infra/error'
import {
  changeEnrollmentAmountSchema,
  changeEnrollmentDaysSchema,
  endEnrollmentSchema,
  enrollmentSchema,
} from '../schemas/enrollment'
import { readActiveBranchCookie } from './branches'

/**
 * Conflito devolvido à interface para confirmação (RN-83).
 *
 * `days` é `Weekday`, não `string`: a interface precisa formatar os dias em
 * português, e alargar para texto aqui a obrigaria a converter de volta.
 */
export interface ScheduleConflictWarning {
  readonly kind: 'SCHEDULE_CONFLICT'
  readonly conflicts: readonly { className: string; days: readonly Weekday[] }[]
}

/**
 * Matricula um aluno — a operação central da unidade.
 *
 * Ordem das verificações, cada uma antes da seguinte:
 *   1. mesma filial      (RN-102)
 *   2. dias da turma     (INV-01, RN-73)  <- a mais importante
 *   3. duplicidade       (RN-82)
 *   4. conflito horário  (RN-83)  <- avisa, não bloqueia
 */
export async function enrollStudentAction(
  formData: FormData,
): Promise<ActionResult<{ id: string } | ScheduleConflictWarning>> {
  // Genérico explícito: sem ele, o compilador infere `T` do primeiro `success`
  // que encontra e recusa os demais ramos da união.
  return handleAction<{ id: string } | ScheduleConflictWarning>(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    // ⚠️ O campo chega como TEXTO no formato brasileiro — "180,00" — porque é
    // isso que o `AmountField` envia. `z.coerce.number()` produziria NaN e a
    // matrícula falharia sempre que o valor tivesse vírgula.
    //
    // `parseCents` devolve `null` em entrada irreconhecível, nunca zero
    // (RN-39): um erro de digitação viraria isenção silenciosa.
    const monthlyAmount = parseCents(String(formData.get('monthlyAmount') ?? ''))
    if (monthlyAmount === null) {
      return failure('O valor da mensalidade não é um número válido.')
    }

    const parsed = enrollmentSchema.safeParse({
      studentId: formData.get('studentId'),
      classId: formData.get('classId'),
      days: formData.getAll('days').map(String),
      monthlyAmount,
      dueDay: formData.get('dueDay'),
      startedAt: formData.get('startedAt'),
      confirmScheduleConflict: formData.get('confirmScheduleConflict') === 'true',
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    const input = parsed.data

    // ---- 1. Mesma filial (RN-102) -------------------------------------
    // `findStudentById` e `findClassById` já filtram pelo escopo. Um deles
    // devolvendo null significa que o registro é de outra filial ou não
    // existe — e a resposta é a mesma, sem revelar qual dos dois.
    const [student, classDetail] = await Promise.all([
      findStudentById(scope, input.studentId),
      findClassById(scope, input.classId),
    ])

    if (student === null) return failure('Aluno não encontrado.')
    if (classDetail === null) return failure('Turma não encontrada.')
    if (!classDetail.active) return failure('Esta turma está inativa.')

    // ---- 2. Dias pertencem à turma (INV-01) ---------------------------
    // ⚠️ A verificação mais importante. Sem ela, o aluno seria matriculado
    // num dia em que a turma não funciona — e nunca apareceria em lista
    // nenhuma, sem ninguém entender por quê.
    if (!daysBelongToClass(input.days, classDetail.days)) {
      return failure(
        `Esta turma funciona apenas em: ${classDetail.days.join(', ')}.`,
      )
    }

    // ---- 3. Duplicidade (RN-82) ---------------------------------------
    if (await hasActiveEnrollmentInClass(scope, input.studentId, input.classId)) {
      return failure('Este aluno já está matriculado nesta turma.')
    }

    // ---- 4. Conflito de horário (RN-83) — AVISA, NÃO BLOQUEIA ---------
    if (!input.confirmScheduleConflict) {
      const others = await findOtherActiveEnrollments(scope, input.studentId, input.classId)
      const conflicts = findScheduleConflicts(input.days, classDetail.schedule, others)

      if (conflicts.length > 0) {
        // Devolve o aviso como sucesso, não como falha: nada deu errado — o
        // dono precisa decidir. Ele sabe coisas que o sistema não sabe:
        // treino extra, reposição, quadra diferente.
        return success<ScheduleConflictWarning>({
          kind: 'SCHEDULE_CONFLICT',
          conflicts: conflicts.map((conflict) => ({
            className: conflict.className,
            days: conflict.days,
          })),
        })
      }
    }

    // ---- Gravação, em transação (matrícula + dias) --------------------
    const created = await createEnrollment(scope, {
      studentId: input.studentId,
      classId: input.classId,
      days: input.days,
      monthlyAmount: input.monthlyAmount,
      dueDay: input.dueDay,
      startedAt: input.startedAt,
    })

    await recordChangeEvent({
      action: 'CREATE',
      actorId: user.id,
      target: 'ENROLLMENT',
      targetId: created.id,
      branchId: scope.active,
      // Q7=C: matrícula é dado crítico — registra valores.
      newValue: {
        studentId: input.studentId,
        classId: input.classId,
        monthlyAmount: input.monthlyAmount,
        dueDay: input.dueDay,
      },
    })

    revalidatePath('/students')
    revalidatePath(`/classes/${input.classId}`)
    return success(created)
  })
}

/**
 * Altera o valor da matrícula — RN-86.
 *
 * ⚠️ **Não sobrescreve o valor corrente.** Agenda o novo valor com vigência
 * no primeiro dia do mês seguinte. É a regra que o dono consegue explicar ao
 * responsável: *"muda no mês que vem"*.
 */
export async function changeEnrollmentAmountAction(
  formData: FormData,
): Promise<ActionResult<{ effectiveFrom: Date }>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    // Mesmo motivo do `enrollStudentAction`: texto brasileiro, não número.
    const amount = parseCents(String(formData.get('amount') ?? ''))
    if (amount === null) {
      return failure('O valor informado não é um número válido.')
    }

    const parsed = changeEnrollmentAmountSchema.safeParse({
      enrollmentId: formData.get('enrollmentId'),
      amount,
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique o valor informado.')
    }

    const enrollment = await findEnrollmentById(scope, parsed.data.enrollmentId)
    if (enrollment === null) return failure('Matrícula não encontrada.')

    const effectiveFrom = nextEffectiveDate(new Date())

    await scheduleAmountChange(scope, parsed.data.enrollmentId, parsed.data.amount, effectiveFrom)

    await recordChangeEvent({
      action: 'UPDATE',
      actorId: user.id,
      target: 'ENROLLMENT',
      targetId: parsed.data.enrollmentId,
      branchId: scope.active,
      previousValue: { monthlyAmount: enrollment.monthlyAmount },
      newValue: { monthlyAmount: parsed.data.amount },
    })

    revalidatePath(`/classes/${enrollment.classId}`)
    revalidatePath(`/students/${enrollment.studentId}`)
    return success({ effectiveFrom })
  })
}

/**
 * Altera os dias da matrícula.
 *
 * Devolve o valor sugerido pela nova quantidade, **sem aplicá-lo**. Mudar os
 * dias e mudar o valor são decisões separadas — o dono pode ter combinado
 * outra coisa com a família.
 */
export async function changeEnrollmentDaysAction(
  formData: FormData,
): Promise<ActionResult<{ suggestedAmount: number | null }>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = changeEnrollmentDaysSchema.safeParse({
      enrollmentId: formData.get('enrollmentId'),
      days: formData.getAll('days').map(String),
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Selecione ao menos um dia.')
    }

    const enrollment = await findEnrollmentById(scope, parsed.data.enrollmentId)
    if (enrollment === null) return failure('Matrícula não encontrada.')

    const classDetail = await findClassById(scope, enrollment.classId)
    if (classDetail === null) return failure('Turma não encontrada.')

    if (!daysBelongToClass(parsed.data.days, classDetail.days)) {
      return failure(`Esta turma funciona apenas em: ${classDetail.days.join(', ')}.`)
    }

    await setEnrollmentDays(scope, parsed.data.enrollmentId, parsed.data.days)

    await recordChangeEvent({
      action: 'UPDATE',
      actorId: user.id,
      target: 'ENROLLMENT',
      targetId: parsed.data.enrollmentId,
      branchId: scope.active,
      previousValue: { days: enrollment.days.length },
      newValue: { days: parsed.data.days.length },
    })

    revalidatePath(`/classes/${enrollment.classId}`)
    return success({
      suggestedAmount: suggestedAmount(classDetail.prices, parsed.data.days),
    })
  })
}

/** Encerra a matrícula na data informada (RN-84). */
export async function endEnrollmentAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = endEnrollmentSchema.safeParse({
      enrollmentId: formData.get('enrollmentId'),
      endedAt: formData.get('endedAt'),
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Informe a data de encerramento.')
    }

    const enrollment = await findEnrollmentById(scope, parsed.data.enrollmentId)
    if (enrollment === null) return failure('Matrícula não encontrada.')

    if (!canEndOn(enrollment.startedAt, parsed.data.endedAt)) {
      return failure('A data de encerramento não pode ser anterior ao início da matrícula.')
    }

    await endEnrollment(scope, parsed.data.enrollmentId, parsed.data.endedAt)

    await recordChangeEvent({
      action: 'DEACTIVATE',
      actorId: user.id,
      target: 'ENROLLMENT',
      targetId: parsed.data.enrollmentId,
      branchId: scope.active,
    })

    revalidatePath(`/classes/${enrollment.classId}`)
    revalidatePath(`/students/${enrollment.studentId}`)
    return success()
  })
}

export async function listClassEnrollmentsAction(
  classId: string,
): Promise<ActionResult<EnrollmentDetail[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)
    return success(await findEnrollmentsOfClass(scope, classId))
  })
}

export async function listStudentEnrollmentsAction(
  studentId: string,
): Promise<ActionResult<EnrollmentDetail[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)
    return success(await findEnrollmentsOfStudent(scope, studentId))
  })
}
