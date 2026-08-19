'use server'

/**
 * "Ver como professor" — pré-visualização de papel para o dono, US-19.
 *
 * ⚠️ ISTO NÃO É IMPERSONAÇÃO. É só troca de tela.
 *
 * O cookie aqui só decide o que é RENDERIZADO (menus, tela inicial). Toda
 * ação continua autorizada pelo papel real do banco, relido em cada guarda
 * (`requireUser`/`requireOwner`/`requireTeacher` em `lib/auth.ts`) — este
 * arquivo nunca é consultado por elas. Um dono "vendo como professor" navega
 * numa casca de professor, mas continua sendo dono para todo efeito de
 * autorização.
 *
 * Por isso a troca é segura sem tocar nas ~20 guardas do sistema: não existe
 * caminho em que ela amplie nem restrinja o que uma ação permite.
 */

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'

import { requireUser } from '../auth'
import { failure, handleAction, success, type ActionResult } from '../infra/error'

const VIEW_AS_COOKIE = 'view_as_role'

/**
 * Ativa ou desativa a pré-visualização como professor.
 *
 * Exclusiva do dono: só ele tem tela alternativa para pré-visualizar. Um
 * professor que tentasse setar o cookie não ganharia nada com isso — a
 * própria tela dele já é a de professor.
 */
export async function setViewAsRoleAction(formData: FormData): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const { user } = await requireUser()

    if (user.role !== 'OWNER') {
      return failure('Pré-visualização de papel é exclusiva do dono.')
    }

    const asTeacher = formData.get('asTeacher') === 'true'
    const cookieStore = await cookies()

    if (asTeacher) {
      cookieStore.set(VIEW_AS_COOKIE, 'TEACHER', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24,
      })
    } else {
      cookieStore.delete(VIEW_AS_COOKIE)
    }

    revalidatePath('/', 'layout')
    return success()
  })
}

/** Lê a preferência de pré-visualização. `false` se ausente ou inválida. */
export async function isPreviewingAsTeacher(): Promise<boolean> {
  const cookieStore = await cookies()
  return cookieStore.get(VIEW_AS_COOKIE)?.value === 'TEACHER'
}
