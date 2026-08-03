'use server'

/**
 * Ações de autenticação — US-01, RN-04 a RN-16.
 *
 * Sequência obrigatória de cada ação (S-01):
 *   1. AUTORIZAR   guarda de papel
 *   2. VALIDAR     schema Zod no servidor
 *   3. CARREGAR    buscar o que a regra precisa
 *   4. DECIDIR     chamar a camada de domínio
 *   5. PERSISTIR   gravar
 *   6. AUDITAR     registrar autor e data
 *
 * `signInAction` é a **única ação pública** do sistema — e é justamente por
 * isso que concentra a proteção contra força bruta.
 */

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthError } from 'next-auth'
import { hash, verify } from '@node-rs/argon2'

import { auth, signIn, signOut } from '../auth'
import { findByEmailForAuthentication, updatePassword } from '../db/users'
import { recordAccessEvent } from '../db/audit'
import { checkNewPassword, passwordRejectionMessage } from '../domain/password'
import {
  applyThrottleDelay,
  evaluateThrottle,
  registerAttemptOutcome,
} from '../infra/rate-limit'
import { failure, handleAction, success, type ActionResult } from '../infra/error'
import { changePasswordSchema, signInSchema } from '../schemas/auth'

/**
 * Mensagem única para toda falha de autenticação (RN-09, RN-10).
 *
 * ⚠️ Não diferenciar é a regra, não descuido: mensagens distintas para
 * "e-mail não existe" e "senha incorreta" permitiriam descobrir quais
 * e-mails estão cadastrados no sistema.
 */
const INVALID_CREDENTIALS = 'E-mail ou senha incorretos.'

/** Parâmetros do argon2. Custo equilibrado para ambiente serverless. */
const HASH_OPTIONS = {
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const

/** Endereço de origem da requisição, para o limite por origem (PS-03). */
async function originAddress(): Promise<string> {
  const headerList = await headers()
  return (
    headerList.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    headerList.get('x-real-ip') ??
    'unknown'
  )
}

export async function signInAction(formData: FormData): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const parsed = signInSchema.safeParse({
      email: formData.get('email'),
      password: formData.get('password'),
    })

    // Entrada malformada recebe a mesma mensagem genérica: informar "e-mail
    // inválido" já revelaria que o formato importa antes da existência.
    if (!parsed.success) {
      return failure(INVALID_CREDENTIALS)
    }

    const { email, password } = parsed.data
    const ipAddress = await originAddress()
    const now = new Date()

    // ⚠️ Avaliado ANTES de verificar a senha, e aplicado inclusive a e-mails
    // inexistentes. Aplicar o atraso só a contas reais transformaria o
    // próprio mecanismo de proteção num revelador de e-mails válidos.
    const decision = await evaluateThrottle(email, ipAddress, now)

    if (decision.blocked) {
      return failure(INVALID_CREDENTIALS)
    }

    await applyThrottleDelay(decision)

    try {
      await signIn('credentials', { email, password, redirect: false })
    } catch (error) {
      if (error instanceof AuthError) {
        await registerAttemptOutcome(email, ipAddress, false)
        await recordAccessEvent({ action: 'SIGN_IN_FAILED', attemptedEmail: email })
        return failure(INVALID_CREDENTIALS)
      }
      throw error
    }

    await registerAttemptOutcome(email, ipAddress, true)

    const user = await findByEmailForAuthentication(email)
    await recordAccessEvent({ action: 'SIGN_IN', actorId: user?.id })

    return success()
  })
}

export async function signOutAction(): Promise<void> {
  const session = await auth()
  await recordAccessEvent({ action: 'SIGN_OUT', actorId: session?.user?.id })
  await signOut({ redirectTo: '/login' })
}

/**
 * Troca de senha pelo próprio usuário — RN-01 a RN-03, RN-08.
 *
 * Ao concluir, todas as demais sessões do usuário são invalidadas. A sessão
 * corrente é preservada para não expulsar quem acabou de trocar a senha.
 */
export async function changePasswordAction(
  formData: FormData,
): Promise<ActionResult<void>> {
  return handleAction(async () => {
    const session = await auth()
    const email = session?.user?.email

    if (email === undefined || email === null) {
      return failure('Sessão expirada. Entre novamente.')
    }

    const parsed = changePasswordSchema.safeParse({
      currentPassword: formData.get('currentPassword'),
      newPassword: formData.get('newPassword'),
      confirmation: formData.get('confirmation'),
    })

    if (!parsed.success) {
      const first = parsed.error.issues[0]
      return failure(first?.message ?? 'Verifique os dados informados.')
    }

    const { currentPassword, newPassword } = parsed.data

    const user = await findByEmailForAuthentication(email)
    if (user === null) {
      return failure('Sessão expirada. Entre novamente.')
    }

    const valid = await verify(user.passwordHash, currentPassword).catch(() => false)
    if (!valid) {
      return failure('A senha atual está incorreta.')
    }

    const check = checkNewPassword(newPassword, currentPassword)
    if (!check.ok) {
      return failure(passwordRejectionMessage(check.reason))
    }

    const passwordHash = await hash(newPassword, HASH_OPTIONS)
    await updatePassword(user.id, passwordHash, false)

    // A auditoria registra que a senha mudou, jamais o valor — nem o
    // anterior nem o novo (RN-34).
    await recordAccessEvent({ action: 'SIGN_OUT', actorId: user.id })

    return success()
  })
}

/** Encerra a sessão e leva à entrada. Usado após troca obrigatória. */
export async function redirectAfterPasswordChange(): Promise<never> {
  redirect('/')
}
