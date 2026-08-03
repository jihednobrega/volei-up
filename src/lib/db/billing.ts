/**
 * Repositório do texto de cobrança — US-16, Q1=C.
 *
 * O texto é único por filial (RN-146) e editável pelo dono. Diferente da data
 * de corte, aqui **a escrita existe e é esperada**: o tom da cobrança é dele,
 * e mudar de ideia sobre uma frase não tem consequência retroativa.
 */

import type { BranchScope } from '../domain/branch'
import { prisma } from './client'

export interface BillingTemplate {
  readonly body: string
  readonly updatedAt: Date
}

/**
 * Lê o texto da filial ativa.
 *
 * Devolve `null` quando a filial ainda não tem texto — possível numa filial
 * criada depois da semente. Quem consome trata o nulo usando o padrão, em vez
 * de exibir tela vazia.
 */
export async function findTemplate(scope: BranchScope): Promise<BillingTemplate | null> {
  const record = await prisma.billingMessageTemplate.findFirst({
    where: { branchId: scope.active },
    select: { body: true, updatedAt: true },
  })

  return record ?? null
}

/**
 * Grava o texto da filial ativa.
 *
 * `upsert` porque a filial pode não ter registro ainda. O autor é gravado —
 * numa escola com dois donos, saber quem mudou a frase que vai para as
 * famílias importa.
 */
export async function saveTemplate(
  scope: BranchScope,
  body: string,
  updatedById: string,
): Promise<void> {
  await prisma.billingMessageTemplate.upsert({
    where: { branchId: scope.active },
    update: { body, updatedById },
    create: { branchId: scope.active, body, updatedById },
  })
}
