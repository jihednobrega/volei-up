'use server'

/**
 * Ações de gestão de filiais — US-21, RN-46 a RN-55.
 *
 * ⚠️ RN-47 é a regra que protege a adoção: com uma única filial, o conceito
 * não aparece na interface. A escola tem uma filial hoje — o recurso não
 * pode acrescentar uma etapa à operação diária nem comprometer a meta de
 * três toques do RNF-02.
 */

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'

import { assertBranchInScope, requireOwner, requireUser } from '../auth'
import {
  countActiveBranches,
  createBranch,
  deactivateBranch,
  findAllBranches,
  findBranchById,
  findBranchesOfUser,
  linkUserToBranch,
  reactivateBranch,
  updateBranch,
  type BranchSummary,
} from '../db/branches'
import { recordChangeEvent } from '../db/audit'
import { canDeactivateBranch, requiresBranchSelection } from '../domain/branch'
import { failure, handleAction, success, type ActionResult } from '../infra/error'
import {
  createBranchSchema,
  switchBranchSchema,
  toggleBranchActiveSchema,
  updateBranchSchema,
} from '../schemas/branch'

/** Nome do cookie que guarda a filial ativa da sessão. */
const ACTIVE_BRANCH_COOKIE = 'active_branch'

export async function createBranchAction(
  formData: FormData,
): Promise<ActionResult<BranchSummary>> {
  return handleAction(async () => {
    const { user: actor } = await requireOwner()

    const parsed = createBranchSchema.safeParse({ name: formData.get('name') })
    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique o nome informado.')
    }

    const branch = await createBranch(parsed.data)

    // Quem cria a filial passa a ter acesso a ela — sem isso, o dono
    // cadastraria uma unidade e não conseguiria operá-la.
    await linkUserToBranch(actor.id, branch.id)

    await recordChangeEvent({
      action: 'CREATE',
      actorId: actor.id,
      target: 'BRANCH',
      targetId: branch.id,
      branchId: branch.id,
    })

    revalidatePath('/branches')
    revalidatePath('/')
    return success(branch)
  })
}

export async function updateBranchAction(
  formData: FormData,
): Promise<ActionResult<BranchSummary>> {
  return handleAction(async () => {
    const context = await requireOwner()

    const parsed = updateBranchSchema.safeParse({
      branchId: formData.get('branchId'),
      name: formData.get('name'),
    })

    if (!parsed.success) {
      return failure(parsed.error.issues[0]?.message ?? 'Verifique os dados informados.')
    }

    // RN-52: acesso a filial fora do vínculo é negado, inclusive quando o
    // identificador é informado diretamente.
    await assertBranchInScope(context, parsed.data.branchId)

    const updated = await updateBranch(parsed.data.branchId, { name: parsed.data.name })

    await recordChangeEvent({
      action: 'UPDATE',
      actorId: context.user.id,
      target: 'BRANCH',
      targetId: parsed.data.branchId,
      branchId: parsed.data.branchId,
    })

    revalidatePath('/branches')
    return success(updated)
  })
}

/**
 * Ativa ou inativa uma filial — RN-48, RN-49.
 *
 * A última filial ativa não pode ser inativada: sem filial, todo dado
 * operacional ficaria órfão e nenhuma consulta escopada funcionaria.
 */
export async function toggleBranchActiveAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const context = await requireOwner()

    const parsed = toggleBranchActiveSchema.safeParse({
      branchId: formData.get('branchId'),
      active: formData.get('active') === 'true',
    })

    if (!parsed.success) {
      return failure('Não foi possível identificar a unidade.')
    }

    const { branchId, active } = parsed.data
    await assertBranchInScope(context, branchId)

    const branch = await findBranchById(branchId)
    if (branch === null) {
      return failure('Unidade não encontrada.')
    }

    if (!active) {
      const activeCount = await countActiveBranches()
      if (!canDeactivateBranch(activeCount)) {
        return failure(
          'Esta é a última unidade ativa. Cadastre outra antes de desativá-la.',
        )
      }
      await deactivateBranch(branchId)
    } else {
      await reactivateBranch(branchId)
    }

    await recordChangeEvent({
      action: active ? 'UPDATE' : 'DEACTIVATE',
      actorId: context.user.id,
      target: 'BRANCH',
      targetId: branchId,
      branchId,
    })

    revalidatePath('/branches')
    revalidatePath('/')
    return success()
  })
}

/**
 * Alterna a filial ativa da sessão (RF-55).
 *
 * Só faz sentido com mais de uma filial. Com uma só, o seletor sequer é
 * renderizado (RN-47) — mas a ação valida assim mesmo, porque a interface
 * não é a fronteira de segurança.
 */
export async function switchActiveBranchAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const context = await requireUser()

    const parsed = switchBranchSchema.safeParse({ branchId: formData.get('branchId') })
    if (!parsed.success) {
      return failure('Não foi possível identificar a unidade.')
    }

    await assertBranchInScope(context, parsed.data.branchId)

    const cookieStore = await cookies()
    cookieStore.set(ACTIVE_BRANCH_COOKIE, parsed.data.branchId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60,
    })

    // A filial ativa escopa dados em praticamente toda a aplicação — turmas,
    // alunos, despesas, relatórios. Revalidar só '/' deixava as demais rotas
    // com cache da filial anterior até um refresh manual.
    revalidatePath('/', 'layout')
    return success()
  })
}

/** Filiais do usuário autenticado, para o seletor e para as listagens. */
export async function listMyBranchesAction(): Promise<ActionResult<BranchSummary[]>> {
  return handleAction(async () => {
    const context = await requireUser()
    return success(await findBranchesOfUser(context.user.id))
  })
}

/** Todas as filiais, para a tela de gestão. Exclusiva do dono. */
export async function listAllBranchesAction(): Promise<ActionResult<BranchSummary[]>> {
  return handleAction(async () => {
    await requireOwner()
    return success(await findAllBranches())
  })
}

/**
 * Indica se a interface deve renderizar o seletor de filial.
 *
 * Falso com uma única filial — e nesse caso o seletor **não é renderizado**,
 * não apenas escondido ou desabilitado (RN-47).
 */
export async function shouldShowBranchSelectorAction(): Promise<boolean> {
  const context = await requireUser()
  return requiresBranchSelection(context.scope.allowed)
}

/** Lê a filial ativa guardada na sessão. */
export async function readActiveBranchCookie(): Promise<string | undefined> {
  const cookieStore = await cookies()
  return cookieStore.get(ACTIVE_BRANCH_COOKIE)?.value
}
