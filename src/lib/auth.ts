/**
 * Autenticação e autorização — C-03, S-01, PS-01, PS-02.
 *
 * =============================================================================
 * ⚠️ ESTE É O ÚNICO MÓDULO QUE PRODUZ `BranchScope`
 * =============================================================================
 *
 * O tipo não tem construtor público. Consequência prática: uma consulta
 * operacional sem escopo de filial **não compila**, porque a assinatura o
 * exige e apenas as guardas daqui o fornecem.
 *
 * É a mesma técnica da allow list do professor — impossibilitar o erro em vez
 * de proibi-lo. Uma consulta escrita distraidamente na U3 não tem como
 * esquecer o filtro de filial.
 * =============================================================================
 *
 * Defesa em profundidade (PS-01), três camadas independentes:
 *   1. middleware de rota  — bloqueia navegação não autenticada
 *   2. guarda na operação  — verifica papel dentro de cada ação
 *   3. projeção na consulta — o dado proibido nunca sai do banco
 *
 * Nenhuma delas é a única linha de defesa.
 */

import NextAuth, { type DefaultSession } from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import { verify } from '@node-rs/argon2'
import type { Role } from '@prisma/client'

// ⚠️ A sessão, as páginas e os callbacks vivem em `auth.config.ts`, que o
// middleware também importa. Este arquivo acrescenta o que **só existe no
// servidor**: o provedor de credenciais, que precisa de banco e de argon2.
import { authConfig } from './auth.config'

import { findByEmailForAuthentication, findUserById } from './db/users'
import { findBranchesOfUser } from './db/branches'
import { recordAccessEvent } from './db/audit'
import { normalizeEmail } from './domain/password'
import type { BranchScope } from './domain/branch'
import { resolveActiveBranch } from './domain/branch'
import { AuthenticationError, AuthorizationError } from './infra/error'
import { log } from './infra/log'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      role: Role
      mustChangePassword: boolean
    } & DefaultSession['user']
  }
}

/** Usuário autenticado, com o escopo de filial resolvido. */
export interface AuthenticatedContext {
  readonly user: {
    readonly id: string
    readonly name: string
    readonly role: Role
    readonly mustChangePassword: boolean
  }
  readonly scope: BranchScope
}

// =============================================================================
// Configuração do Auth.js
// =============================================================================

export const { handlers, signIn, signOut, auth } = NextAuth({
  // Base compartilhada com o middleware. Ver o cabeçalho de auth.config.ts.
  ...authConfig,

  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },

      /**
       * ⚠️ O rate limiting NÃO acontece aqui.
       *
       * Ele é aplicado na ação `signInAction`, antes desta chamada, porque
       * precisa do endereço de origem — que o provedor de credenciais não
       * recebe. Ver `actions/auth.ts`.
       */
      async authorize(credentials) {
        const email = normalizeEmail(String(credentials?.email ?? ''))
        const password = String(credentials?.password ?? '')

        if (email === '' || password === '') return null

        const user = await findByEmailForAuthentication(email)

        // RN-09 e RN-10: os três casos de falha — e-mail inexistente, senha
        // incorreta e usuário inativo — produzem exatamente o mesmo
        // resultado. Diferenciá-los permitiria descobrir quais e-mails
        // existem no sistema.
        if (user === null || !user.active) {
          // Verificação artificial para que o tempo de resposta não denuncie
          // a ausência do usuário. Sem isso, a diferença de milissegundos
          // entre "não achei" e "achei mas a senha está errada" vira um
          // oráculo de e-mails válidos.
          await verify(DUMMY_HASH, password).catch(() => false)
          return null
        }

        const valid = await verify(user.passwordHash, password).catch(() => false)
        if (!valid) return null

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          mustChangePassword: user.mustChangePassword,
        }
      },
    }),
  ],

})

/**
 * Hash descartável usado apenas para igualar o tempo de resposta quando o
 * usuário não existe. Não corresponde a senha alguma.
 */
const DUMMY_HASH =
  '$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHRzb21lc2FsdA$Kb4nBhbCPtQBrBHBmv6qgHTPvJHVMMRRuNPQoJKVvYE'

// =============================================================================
// Guardas
// =============================================================================

/**
 * Constrói o escopo de filial.
 *
 * ⚠️ Função privada. É o único ponto do sistema que produz um `BranchScope`.
 * Exportá-la anularia a garantia estrutural do INV-08.
 */
function buildScope(allowed: readonly string[], active: string): BranchScope {
  return { allowed, active, __brand: 'BranchScope' }
}

/**
 * Exige sessão válida e devolve o contexto autenticado.
 *
 * ⚠️ Interrompe a operação em falha — nunca devolve `null`. Não existe
 * caminho em que a operação prossiga após a guarda falhar (RN-17,
 * SECURITY-15: falha fecha o acesso).
 *
 * RN-23: o papel é relido do banco, não aceito apenas pelo conteúdo do
 * cookie. Um usuário rebaixado ou desativado perde o acesso na operação
 * seguinte, sem aguardar a expiração da sessão.
 */
export async function requireUser(
  chosenBranchId?: string | undefined,
): Promise<AuthenticatedContext> {
  const session = await auth()
  const userId = session?.user?.id

  if (userId === undefined) {
    throw new AuthenticationError()
  }

  const user = await findUserById(userId)
  if (user === null || !user.active) {
    log.security('Sessão de usuário inexistente ou inativo', { userId })
    throw new AuthenticationError()
  }

  const branches = await findBranchesOfUser(userId)
  const allowed = branches.map((branch) => branch.id)
  const active = resolveActiveBranch(allowed, chosenBranchId)

  // RN-50 garante ao menos um vínculo. Se chegou aqui sem filial, o dado
  // está inconsistente — e falha fechada é a resposta correta.
  if (active === null) {
    log.error('Usuário sem vínculo de filial', { userId })
    throw new AuthorizationError('Seu acesso não está vinculado a nenhuma unidade.')
  }

  return {
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    },
    scope: buildScope(allowed, active),
  }
}

/** Exige papel `OWNER`. Registra a negação (RN-19). */
export async function requireOwner(
  chosenBranchId?: string | undefined,
): Promise<AuthenticatedContext> {
  const context = await requireUser(chosenBranchId)

  if (context.user.role !== 'OWNER') {
    log.security('Acesso negado: operação exclusiva do dono', {
      userId: context.user.id,
    })
    await recordAccessEvent({ action: 'ACCESS_DENIED', actorId: context.user.id })
    throw new AuthorizationError()
  }

  return context
}

/** Exige papel `TEACHER`. */
export async function requireTeacher(
  chosenBranchId?: string | undefined,
): Promise<AuthenticatedContext> {
  const context = await requireUser(chosenBranchId)

  if (context.user.role !== 'TEACHER') {
    log.security('Acesso negado: operação exclusiva do professor', {
      userId: context.user.id,
    })
    await recordAccessEvent({ action: 'ACCESS_DENIED', actorId: context.user.id })
    throw new AuthorizationError()
  }

  return context
}

/**
 * Verifica que o escopo alcança a filial informada.
 *
 * Usada quando a filial vem do pedido, e não da sessão — o caso do acesso
 * por identificador direto, que a RN-52 exige negar.
 */
export async function assertBranchInScope(
  context: AuthenticatedContext,
  branchId: string,
): Promise<void> {
  if (!context.scope.allowed.includes(branchId)) {
    log.security('Acesso negado: filial fora do vínculo', {
      userId: context.user.id,
      branchId,
    })
    await recordAccessEvent({ action: 'ACCESS_DENIED', actorId: context.user.id })
    throw new AuthorizationError()
  }
}
