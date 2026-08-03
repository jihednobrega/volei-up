/**
 * Repositório de filiais — INV-08, RF-52 a RF-55.
 *
 * Camada de dados: consultas e gravações, sem regra de negócio. As decisões
 * sobre escopo e sobre poder inativar vivem em `domain/branch.ts`.
 */

import { prisma } from './client'

export interface BranchInput {
  readonly name: string
}

/** Resumo exibido em listas e no seletor de filial. */
export interface BranchSummary {
  readonly id: string
  readonly name: string
  readonly active: boolean
}

export function findActiveBranches(): Promise<BranchSummary[]> {
  return prisma.branch.findMany({
    where: { active: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, active: true },
  })
}

export function findAllBranches(): Promise<BranchSummary[]> {
  return prisma.branch.findMany({
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
    select: { id: true, name: true, active: true },
  })
}

export function findBranchById(id: string): Promise<BranchSummary | null> {
  return prisma.branch.findUnique({
    where: { id },
    select: { id: true, name: true, active: true },
  })
}

/** Filiais às quais um usuário está vinculado. Consulta de altíssima frequência. */
export async function findBranchesOfUser(userId: string): Promise<BranchSummary[]> {
  const links = await prisma.userBranch.findMany({
    where: { userId, branch: { active: true } },
    orderBy: { branch: { name: 'asc' } },
    select: { branch: { select: { id: true, name: true, active: true } } },
  })
  return links.map((link) => link.branch)
}

/** Quantidade de filiais ativas. Alimenta a regra RN-48. */
export function countActiveBranches(): Promise<number> {
  return prisma.branch.count({ where: { active: true } })
}

export function createBranch(data: BranchInput): Promise<BranchSummary> {
  return prisma.branch.create({
    data: { name: data.name },
    select: { id: true, name: true, active: true },
  })
}

export function updateBranch(id: string, data: BranchInput): Promise<BranchSummary> {
  return prisma.branch.update({
    where: { id },
    data: { name: data.name },
    select: { id: true, name: true, active: true },
  })
}

/**
 * Inativa uma filial. Nunca exclui (RN-49).
 *
 * A verificação de que não é a última ativa acontece na ação, usando
 * `countActiveBranches` e `canDeactivateBranch`.
 */
export async function deactivateBranch(id: string): Promise<void> {
  await prisma.branch.update({ where: { id }, data: { active: false } })
}

export async function reactivateBranch(id: string): Promise<void> {
  await prisma.branch.update({ where: { id }, data: { active: true } })
}

/** Vincula um usuário a uma filial (RF-53). Idempotente. */
export async function linkUserToBranch(userId: string, branchId: string): Promise<void> {
  await prisma.userBranch.upsert({
    where: { userId_branchId: { userId, branchId } },
    create: { userId, branchId },
    update: {},
  })
}

/**
 * Substitui o conjunto de filiais de um usuário, em transação.
 *
 * Remover e inserir em operações separadas deixaria uma janela em que o
 * usuário não teria filial alguma — violando a RN-50 e podendo derrubá-lo
 * do sistema no meio da operação.
 */
export async function setUserBranches(
  userId: string,
  branchIds: readonly string[],
): Promise<void> {
  await prisma.$transaction([
    prisma.userBranch.deleteMany({
      where: { userId, branchId: { notIn: [...branchIds] } },
    }),
    ...branchIds.map((branchId) =>
      prisma.userBranch.upsert({
        where: { userId_branchId: { userId, branchId } },
        create: { userId, branchId },
        update: {},
      }),
    ),
  ])
}
