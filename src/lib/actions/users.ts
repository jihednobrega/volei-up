'use server'

/**
 * Ações de gestão de usuários — US-02, RN-24 a RN-29.
 *
 * Todas exigem papel `OWNER`. A guarda é chamada **dentro** de cada ação,
 * mesmo existindo middleware de rota (RN-22) — o middleware protege a
 * navegação, a guarda protege a operação.
 */

import { revalidatePath } from 'next/cache'
import { hash } from '@node-rs/argon2'

import { requireOwner } from '../auth'
import {
  countActiveOwners,
  createUser,
  findAllUsers,
  findUserByEmail,
  findUserById,
  setUserActive,
  updatePassword,
  updateUserProfile,
  type UserSummary,
} from '../db/users'
import { setUserBranches } from '../db/branches'
import { recordChangeEvent } from '../db/audit'
import { failure, handleAction, success, type ActionResult } from '../infra/error'
import {
  createTeacherSchema,
  resetPasswordSchema,
  setUserBranchesSchema,
  toggleUserActiveSchema,
  updateUserSchema,
} from '../schemas/user'

const HASH_OPTIONS = {
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const

/** Cadastra um professor (RF-03). */
export async function createTeacherAction(
  formData: FormData,
): Promise<ActionResult<UserSummary>> {
  return handleAction(async () => {
    const { user: actor } = await requireOwner()

    const parsed = createTeacherSchema.safeParse({
      name: formData.get('name'),
      email: formData.get('email'),
      initialPassword: formData.get('initialPassword'),
      branchIds: formData.getAll('branchIds').map(String),
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    const { name, email, initialPassword, branchIds } = parsed.data

    // RN-24: e-mail duplicado recebe mensagem específica. Aqui a distinção é
    // correta — quem cadastra é o dono, não um visitante anônimo, e esconder
    // a razão só o faria tentar de novo sem entender.
    const existing = await findUserByEmail(email)
    if (existing !== null) {
      return failure('Já existe um acesso com esse e-mail.')
    }

    const passwordHash = await hash(initialPassword, HASH_OPTIONS)

    // RN-05: o usuário nasce obrigado a trocar a senha no primeiro acesso.
    // Isso garante que a senha em uso não seja conhecida pelo dono — o que
    // importa se algum dia houver dúvida sobre quem acessou o quê.
    const created = await createUser({
      name,
      email,
      passwordHash,
      role: 'TEACHER',
      branchIds,
    })

    await recordChangeEvent({
      action: 'CREATE',
      actorId: actor.id,
      target: 'USER',
      targetId: created.id,
      // Q7=C: alteração de usuário registra apenas metadados. Valores
      // anterior e novo ficam reservados a financeiro e matrícula.
    })

    revalidatePath('/users')
    return success(created)
  })
}

export async function updateUserAction(
  userId: string,
  formData: FormData,
): Promise<ActionResult<UserSummary>> {
  return handleAction(async () => {
    const { user: actor } = await requireOwner()

    const parsed = updateUserSchema.safeParse({
      name: formData.get('name'),
      email: formData.get('email'),
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    const existing = await findUserByEmail(parsed.data.email)
    if (existing !== null && existing.id !== userId) {
      return failure('Já existe um acesso com esse e-mail.')
    }

    const updated = await updateUserProfile(userId, parsed.data)

    await recordChangeEvent({
      action: 'UPDATE',
      actorId: actor.id,
      target: 'USER',
      targetId: userId,
    })

    revalidatePath('/users')
    return success(updated)
  })
}

/**
 * Ativa ou desativa um acesso — RN-25, RN-26.
 *
 * A regra do último dono ativo é verificada aqui, e não no banco, porque
 * depende de contagem: o banco não tem como expressar "ao menos um registro
 * com estas características deve permanecer".
 */
export async function toggleUserActiveAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const { user: actor } = await requireOwner()

    const parsed = toggleUserActiveSchema.safeParse({
      userId: formData.get('userId'),
      active: formData.get('active') === 'true',
    })

    if (!parsed.success) {
      return failure('Não foi possível identificar o acesso.')
    }

    const { userId, active } = parsed.data
    const target = await findUserById(userId)

    if (target === null) {
      return failure('Acesso não encontrado.')
    }

    if (!active && target.role === 'OWNER') {
      const owners = await countActiveOwners()
      if (owners <= 1) {
        // RN-25: o sistema nunca fica sem administrador. Sem esta regra, o
        // dono poderia desativar a si próprio e perder o acesso ao sistema
        // de forma irreversível.
        return failure(
          'Este é o último acesso de administrador ativo. Cadastre outro antes de desativá-lo.',
        )
      }
    }

    await setUserActive(userId, active)

    await recordChangeEvent({
      action: active ? 'UPDATE' : 'DEACTIVATE',
      actorId: actor.id,
      target: 'USER',
      targetId: userId,
    })

    revalidatePath('/users')
    return success()
  })
}

/**
 * Redefine a senha de um professor — RN-06, Q3=A do Functional Design.
 *
 * ⚠️ Limitação conhecida e aceita: o dono redefine a senha de professores,
 * mas não há caminho automático se o **próprio dono** esquecer a dele. Esse
 * caso exige intervenção técnica direta e foi registrado como risco aceito.
 */
export async function resetTeacherPasswordAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const { user: actor } = await requireOwner()

    const parsed = resetPasswordSchema.safeParse({
      userId: formData.get('userId'),
      temporaryPassword: formData.get('temporaryPassword'),
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    const { userId, temporaryPassword } = parsed.data
    const target = await findUserById(userId)

    if (target === null) {
      return failure('Acesso não encontrado.')
    }

    // O dono não redefine a senha de outro dono: seria escalonamento lateral
    // de privilégio entre contas de mesmo nível.
    if (target.role !== 'TEACHER') {
      return failure('Só é possível redefinir a senha de professores.')
    }

    const passwordHash = await hash(temporaryPassword, HASH_OPTIONS)
    // RN-06: senha redefinida obriga troca no acesso seguinte.
    await updatePassword(userId, passwordHash, true)

    await recordChangeEvent({
      action: 'UPDATE',
      actorId: actor.id,
      target: 'USER',
      targetId: userId,
    })

    revalidatePath('/users')
    return success()
  })
}

/** Define em quais filiais o usuário atua (RF-53). */
export async function setUserBranchesAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const { user: actor } = await requireOwner()

    const parsed = setUserBranchesSchema.safeParse({
      userId: formData.get('userId'),
      branchIds: formData.getAll('branchIds').map(String),
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Selecione pelo menos uma unidade.')
    }

    await setUserBranches(parsed.data.userId, parsed.data.branchIds)

    await recordChangeEvent({
      action: 'UPDATE',
      actorId: actor.id,
      target: 'USER',
      targetId: parsed.data.userId,
    })

    revalidatePath('/users')
    return success()
  })
}

/** Lista de usuários para a tela de gestão. */
export async function listUsersAction(): Promise<ActionResult<UserSummary[]>> {
  return handleAction(async () => {
    await requireOwner()
    return success(await findAllUsers())
  })
}
