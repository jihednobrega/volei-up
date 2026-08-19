/**
 * Repositório de usuários — RF-01 a RF-03, RN-24 a RN-29.
 *
 * Camada de dados. As regras sobre senha e sobre o último dono ativo vivem
 * em `domain/password.ts` e nas ações.
 *
 * ⚠️ NENHUMA consulta deste módulo devolve `passwordHash` ou `mfaSecret`,
 * exceto `findByEmailForAuthentication`, cujo nome declara a exceção. Todas
 * as demais usam projeção explícita.
 */

import type { Role } from '@prisma/client'
import { prisma } from './client'

/** Projeção padrão. Não inclui hash de senha nem segredo de MFA. */
export interface UserSummary {
  readonly id: string
  readonly name: string
  readonly email: string
  readonly role: Role
  readonly active: boolean
  readonly mustChangePassword: boolean
  readonly mfaEnabled: boolean
}

const USER_SUMMARY_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  mustChangePassword: true,
  mfaEnabled: true,
} as const

export interface CreateUserInput {
  readonly name: string
  readonly email: string
  readonly passwordHash: string
  readonly role: Role
  readonly branchIds: readonly string[]
}

/**
 * Busca para autenticação. **Única** consulta que devolve o hash da senha.
 *
 * O nome explicita o propósito para que qualquer uso fora do fluxo de
 * autenticação seja visível em revisão de código.
 */
export function findByEmailForAuthentication(email: string) {
  return prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      passwordHash: true,
      role: true,
      active: true,
      mustChangePassword: true,
      mfaEnabled: true,
      mfaSecret: true,
    },
  })
}

export function findUserById(id: string): Promise<UserSummary | null> {
  return prisma.user.findUnique({ where: { id }, select: USER_SUMMARY_SELECT })
}

export function findUserByEmail(email: string): Promise<UserSummary | null> {
  return prisma.user.findUnique({ where: { email }, select: USER_SUMMARY_SELECT })
}

/** Lista para a tela de gestão de usuários. Inativos ao final. */
export function findAllUsers(): Promise<UserSummary[]> {
  return prisma.user.findMany({
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
    select: USER_SUMMARY_SELECT,
  })
}

/** Quantidade de donos ativos. Alimenta a regra RN-25. */
export function countActiveOwners(): Promise<number> {
  return prisma.user.count({ where: { role: 'OWNER', active: true } })
}

/**
 * Um professor ativo vinculado à filial, para o modo "ver como professor" do
 * dono (US-19). Sem isto, a pré-visualização mostraria sempre a agenda vazia
 * do próprio dono — ele nunca é professor de turma alguma.
 *
 * Não é dado sensível: só o identificador, que alimenta consultas já
 * restritas em `lib/db/teacher`. Por isso não vive naquele módulo.
 */
export async function findTeacherIdInBranch(branchId: string): Promise<string | null> {
  const link = await prisma.userBranch.findFirst({
    where: { branchId, user: { role: 'TEACHER', active: true } },
    orderBy: { user: { name: 'asc' } },
    select: { userId: true },
  })
  return link?.userId ?? null
}

/**
 * Cria usuário e seus vínculos de filial na mesma transação.
 *
 * A RN-50 exige ao menos um vínculo. Criar o usuário e vincular em operações
 * separadas deixaria uma janela em que ele existiria sem filial — e nesse
 * estado nenhuma consulta operacional funcionaria para ele.
 */
export async function createUser(input: CreateUserInput): Promise<UserSummary> {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role,
        // RN-05: usuário criado precisa trocar a senha no primeiro acesso.
        mustChangePassword: true,
      },
      select: USER_SUMMARY_SELECT,
    })

    await tx.userBranch.createMany({
      data: input.branchIds.map((branchId) => ({ userId: user.id, branchId })),
    })

    return user
  })
}

export function updateUserProfile(
  id: string,
  data: { name: string; email: string },
): Promise<UserSummary> {
  return prisma.user.update({
    where: { id },
    data: { name: data.name, email: data.email },
    select: USER_SUMMARY_SELECT,
  })
}

/**
 * Grava nova senha.
 *
 * `mustChangePassword` recebe `false` quando o próprio usuário trocou, e
 * `true` quando o dono redefiniu (RN-06) — daí o parâmetro explícito, em vez
 * de assumir um dos casos.
 */
export async function updatePassword(
  id: string,
  passwordHash: string,
  mustChangePassword: boolean,
): Promise<void> {
  await prisma.user.update({
    where: { id },
    data: { passwordHash, mustChangePassword },
  })
}

/** Ativa ou desativa. Nunca exclui (RN-27). */
export async function setUserActive(id: string, active: boolean): Promise<void> {
  await prisma.user.update({ where: { id }, data: { active } })
}

/** Ativa ou desativa o segundo fator (Q5=A — suportado, porém opcional). */
export async function setMfa(
  id: string,
  enabled: boolean,
  secret: string | null,
): Promise<void> {
  await prisma.user.update({
    where: { id },
    data: { mfaEnabled: enabled, mfaSecret: secret },
  })
}
