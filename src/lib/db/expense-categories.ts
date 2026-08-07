/**
 * Repositório de categorias de despesa — US-15, RN-129 a RN-132.
 *
 * ⚠️ Categorias são globais, não escopadas por filial (ver comentário no
 * model `ExpenseCategory`). Nenhuma consulta aqui recebe `BranchScope`.
 */

import { prisma } from './client'

export interface CategoryDetail {
  readonly id: string
  readonly name: string
  readonly isSystem: boolean
  readonly active: boolean
}

const SELECT = { id: true, name: true, isSystem: true, active: true } as const

export function findCategories(
  options: { readonly includeInactive?: boolean } = {},
): Promise<CategoryDetail[]> {
  return prisma.expenseCategory.findMany({
    where: options.includeInactive === true ? {} : { active: true },
    // Categorias do sistema primeiro: são as mais usadas, e no celular a
    // primeira tela da lista é a que evita rolagem.
    orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    select: SELECT,
  })
}

export function findCategoryById(id: string): Promise<CategoryDetail | null> {
  return prisma.expenseCategory.findFirst({
    where: { id },
    select: SELECT,
  })
}

/** RN-130: nome único, sem diferenciar maiúsculas. */
export function findCategoryByName(name: string): Promise<CategoryDetail | null> {
  return prisma.expenseCategory.findFirst({
    where: { name: { equals: name.trim(), mode: 'insensitive' } },
    select: SELECT,
  })
}

export function createCategory(name: string): Promise<CategoryDetail> {
  return prisma.expenseCategory.create({
    // Criada pelo dono: `isSystem` falso, distinguindo do que veio pronto.
    data: { name: name.trim(), isSystem: false },
    select: SELECT,
  })
}

export async function renameCategory(id: string, name: string): Promise<void> {
  await prisma.expenseCategory.updateMany({
    where: { id },
    data: { name: name.trim() },
  })
}

/**
 * Inativa ou reativa a categoria — RN-131, RN-132.
 *
 * ⚠️ **Não existe exclusão de categoria neste módulo.** A ausência é a regra.
 *
 * Excluir deixaria despesas apontando para categoria inexistente, que
 * apareceriam no relatório sem classificação e sem explicação. A inativação
 * some da seleção de novas despesas; as antigas continuam exibindo o nome.
 */
export async function setCategoryActive(id: string, active: boolean): Promise<void> {
  await prisma.expenseCategory.updateMany({
    where: { id },
    data: { active },
  })
}
