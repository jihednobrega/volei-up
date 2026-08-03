'use server'

/**
 * Ações de aluno — US-04, US-05.
 */

import { revalidatePath } from 'next/cache'

import { requireOwner } from '../auth'
import {
  createStudent,
  deactivateStudent,
  findStudentById,
  findStudents,
  hasFinancialHistory,
  reactivateStudent,
  searchStudentsByName,
  updateStudent,
  type StudentDetail,
  type StudentListItem,
} from '../db/students'
import { recordChangeEvent } from '../db/audit'
import { canBeDeleted } from '../domain/student'
import { failure, handleAction, success, type ActionResult } from '../infra/error'
import { deactivateStudentSchema, studentSchema } from '../schemas/student'
import { readActiveBranchCookie } from './branches'

function readStudentForm(formData: FormData) {
  return {
    name: formData.get('name'),
    birthDate: formData.get('birthDate'),
    phone: emptyToUndefined(formData.get('phone')),
    guardianName: emptyToUndefined(formData.get('guardianName')),
    guardianPhone: emptyToUndefined(formData.get('guardianPhone')),
    guardianCpf: emptyToUndefined(formData.get('guardianCpf')),
  }
}

/** Campo em branco é ausência, não string vazia — o schema trata `undefined`. */
function emptyToUndefined(value: FormDataEntryValue | null): string | undefined {
  const text = value === null ? '' : String(value).trim()
  return text === '' ? undefined : text
}

export async function createStudentAction(
  formData: FormData,
): Promise<ActionResult<StudentDetail>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = studentSchema.safeParse(readStudentForm(formData))
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    const student = await createStudent(scope, parsed.data)

    await recordChangeEvent({
      action: 'CREATE',
      actorId: user.id,
      target: 'STUDENT',
      targetId: student.id,
      branchId: scope.active,
    })

    revalidatePath('/students')
    return success(student)
  })
}

export async function updateStudentAction(
  studentId: string,
  formData: FormData,
): Promise<ActionResult<StudentDetail>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = studentSchema.safeParse(readStudentForm(formData))
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    // RN-103: aluno de outra filial não é alcançável, nem informando o id.
    const existing = await findStudentById(scope, studentId)
    if (existing === null) {
      return failure('Aluno não encontrado.')
    }

    const updated = await updateStudent(scope, studentId, parsed.data)

    await recordChangeEvent({
      action: 'UPDATE',
      actorId: user.id,
      target: 'STUDENT',
      targetId: studentId,
      branchId: scope.active,
    })

    revalidatePath('/students')
    revalidatePath(`/students/${studentId}`)
    return success(updated)
  })
}

/**
 * Inativa o aluno e encerra suas matrículas (RN-62).
 *
 * As duas operações acontecem em transação no repositório: separadas,
 * deixariam o aluno inativo com matrícula ativa — sumindo das listas mas
 * continuando a gerar vencimento.
 */
export async function deactivateStudentAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    const parsed = deactivateStudentSchema.safeParse({
      studentId: formData.get('studentId'),
      endedAt: formData.get('endedAt') ?? new Date(),
    })

    if (!parsed.success) {
      return failure('Não foi possível identificar o aluno.')
    }

    const student = await findStudentById(scope, parsed.data.studentId)
    if (student === null) {
      return failure('Aluno não encontrado.')
    }

    await deactivateStudent(scope, parsed.data.studentId, parsed.data.endedAt)

    await recordChangeEvent({
      action: 'DEACTIVATE',
      actorId: user.id,
      target: 'STUDENT',
      targetId: parsed.data.studentId,
      branchId: scope.active,
    })

    revalidatePath('/students')
    return success()
  })
}

export async function reactivateStudentAction(
  studentId: string,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { user, scope } = await requireOwner(branch)

    await reactivateStudent(scope, studentId)

    await recordChangeEvent({
      action: 'UPDATE',
      actorId: user.id,
      target: 'STUDENT',
      targetId: studentId,
      branchId: scope.active,
    })

    revalidatePath('/students')
    return success()
  })
}

/**
 * Verifica se o aluno pode ser excluído em definitivo (RN-61).
 *
 * Não existe ação de exclusão — esta função serve para a interface explicar
 * ao dono por que só há a opção de inativar.
 */
export async function canDeleteStudentAction(
  studentId: string,
): Promise<ActionResult<boolean>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const hasHistory = await hasFinancialHistory(scope, studentId)
    return success(canBeDeleted(hasHistory))
  })
}

/**
 * Projeção completa de um aluno, para edição.
 *
 * A lista não carrega CPF nem contato do responsável — dado pessoal só sai do
 * banco quando há motivo. Aqui há: o dono abriu o cadastro para alterá-lo.
 */
export async function getStudentAction(
  studentId: string,
): Promise<ActionResult<StudentDetail>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const student = await findStudentById(scope, studentId)
    if (student === null) return failure('Aluno não encontrado.')

    return success(student)
  })
}

export async function listStudentsAction(
  includeInactive = false,
): Promise<ActionResult<StudentListItem[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)
    return success(await findStudents(scope, { includeInactive }))
  })
}

export async function searchStudentsAction(
  term: string,
): Promise<ActionResult<StudentListItem[]>> {
  return handleAction(async () => {
    const branch = await readActiveBranchCookie()
    const { scope } = await requireOwner(branch)

    const trimmed = term.trim()
    if (trimmed === '') return success([])

    return success(await searchStudentsByName(scope, trimmed))
  })
}
