'use server'

/**
 * Ações de turma — US-07, US-08.
 */

import { revalidatePath } from 'next/cache'
import type { Weekday } from '@prisma/client'

import { requireOwner } from '../auth'
import {
  countActiveEnrollmentsUsingDays,
  createClass,
  findClassById,
  findClasses,
  setClassActive,
  setClassPrices,
  updateClass,
  type ClassDetail,
  type ClassListItem,
} from '../db/classes'
import { recordChangeEvent } from '../db/audit'
import { isValidPriceTier, missingPriceTiers } from '../domain/class'
import { parseCents } from '../domain/money'
import { failure, handleAction, success, type ActionResult } from '../infra/error'
import { classSchema, priceTableSchema, toggleClassActiveSchema } from '../schemas/class'
import { readActiveBranchCookie } from './branches'

function readClassForm(formData: FormData) {
  const teacherId = String(formData.get('teacherId') ?? '').trim()
  const level = String(formData.get('level') ?? '').trim()

  return {
    name: formData.get('name'),
    level: level === '' ? undefined : level,
    schedule: formData.get('schedule'),
    // Q8=A: campo vazio significa turma sem professor, não erro.
    teacherId: teacherId === '' ? undefined : teacherId,
    days: formData.getAll('days').map(String),
  }
}

export async function createClassAction(
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = classSchema.safeParse(readClassForm(formData))
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    const created = await createClass(scope, parsed.data)

    await recordChangeEvent({
      action: 'CREATE',
      actorId: user.id,
      target: 'CLASS',
      targetId: created.id,
      branchId: scope.active,
    })

    revalidatePath('/classes')
    return success(created)
  })
}

/**
 * Atualiza a turma, inclusive seus dias.
 *
 * ⚠️ RN-68: remover um dia usado por matrícula ativa é **recusado**. Sem essa
 * regra, o aluno sumiria da lista de chamada e ninguém entenderia por quê.
 */
export async function updateClassAction(
  classId: string,
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = classSchema.safeParse(readClassForm(formData))
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    const existing = await findClassById(scope, classId)
    if (existing === null) return failure('Turma não encontrada.')

    const removedDays = existing.days.filter(
      (day) => !parsed.data.days.includes(day),
    ) as Weekday[]

    if (removedDays.length > 0) {
      const affected = await countActiveEnrollmentsUsingDays(scope, classId, removedDays)

      if (affected > 0) {
        const plural = affected === 1 ? 'matrícula ativa usa' : 'matrículas ativas usam'
        return failure(
          `${affected} ${plural} ${removedDays.length === 1 ? 'este dia' : 'estes dias'}. ` +
            'Altere as matrículas antes de remover o dia da turma.',
        )
      }
    }

    await updateClass(scope, classId, parsed.data)

    await recordChangeEvent({
      action: 'UPDATE',
      actorId: user.id,
      target: 'CLASS',
      targetId: classId,
      branchId: scope.active,
    })

    revalidatePath('/classes')
    revalidatePath(`/classes/${classId}`)
    return success()
  })
}

/**
 * Define a tabela de preços — US-08.
 *
 * Os valores chegam como texto digitado e são convertidos para centavos aqui
 * (INV-04). Entrada irreconhecível é recusada, **nunca convertida para zero**
 * — o que transformaria um erro de digitação numa isenção.
 */
export async function setClassPricesAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const classId = String(formData.get('classId') ?? '')
    const existing = await findClassById(scope, classId)
    if (existing === null) return failure('Turma não encontrada.')

    const tiers: { dayCount: number; amount: number }[] = []

    for (let dayCount = 1; dayCount <= existing.days.length; dayCount++) {
      const raw = String(formData.get(`amount-${dayCount}`) ?? '').trim()

      if (raw === '') {
        return failure(
          `Informe o valor para ${dayCount} ${dayCount === 1 ? 'dia' : 'dias'} por semana.`,
        )
      }

      const amount = parseCents(raw)
      if (amount === null) {
        return failure(
          `O valor para ${dayCount} ${dayCount === 1 ? 'dia' : 'dias'} não é um número válido.`,
        )
      }

      tiers.push({ dayCount, amount })
    }

    const parsed = priceTableSchema.safeParse({ classId, tiers })
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os valores informados.')
    }

    for (const tier of parsed.data.tiers) {
      if (!isValidPriceTier(tier, existing.days.length)) {
        return failure('Há um valor inválido na tabela de preços.')
      }
    }

    await setClassPrices(scope, classId, parsed.data.tiers)

    await recordChangeEvent({
      action: 'UPDATE',
      actorId: user.id,
      target: 'CLASS',
      targetId: classId,
      branchId: scope.active,
    })

    revalidatePath(`/classes/${classId}`)
    return success()
  })
}

export async function toggleClassActiveAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = toggleClassActiveSchema.safeParse({
      classId: formData.get('classId'),
      active: formData.get('active') === 'true',
    })

    if (!parsed.success) return failure('Não foi possível identificar a turma.')

    await setClassActive(scope, parsed.data.classId, parsed.data.active)

    await recordChangeEvent({
      action: parsed.data.active ? 'UPDATE' : 'DEACTIVATE',
      actorId: user.id,
      target: 'CLASS',
      targetId: parsed.data.classId,
      branchId: scope.active,
    })

    revalidatePath('/classes')
    return success()
  })
}

export async function listClassesAction(
  includeInactive = false,
): Promise<ActionResult<ClassListItem[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)
    return success(await findClasses(scope, { includeInactive }))
  })
}

export async function getClassAction(
  classId: string,
): Promise<ActionResult<ClassDetail>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const detail = await findClassById(scope, classId)
    if (detail === null) return failure('Turma não encontrada.')

    return success(detail)
  })
}

/**
 * Quantidades de dias ainda sem preço definido.
 *
 * Alimenta o aviso da interface — uma turma sem tabela completa não pode
 * receber matrículas em todas as configurações (RN-71).
 */
export async function missingPricesAction(
  classId: string,
): Promise<ActionResult<number[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const detail = await findClassById(scope, classId)
    if (detail === null) return failure('Turma não encontrada.')

    return success(missingPriceTiers(detail.prices, detail.days.length))
  })
}
