/**
 * =============================================================================
 * DATA DE CORTE — INV-07, RN-133, RN-134
 * =============================================================================
 *
 * ⚠️ **ESTE MÓDULO EXPORTA UMA ÚNICA FUNÇÃO, E É DE LEITURA.**
 *
 * A ausência de escrita não é esquecimento — é a regra RN-134 expressa em
 * código. Existe um teste que verifica esta lista de exportações e falha se
 * alguém acrescentar uma função de gravação, no mesmo estilo do teste que
 * trava `retryRead` em `infra/retry.ts`.
 *
 * ---------------------------------------------------------------------------
 * POR QUE NÃO SE ESCREVE A DATA DE CORTE PELA APLICAÇÃO
 * ---------------------------------------------------------------------------
 * Ela é a fronteira contratual entre o que o sistema garante e o que
 * permaneceu nas planilhas.
 *
 * Movê-la para trás faria o sistema passar a afirmar que garante meses que
 * ele nunca teve. Movê-la para a frente descartaria meses que ele registrou.
 * Nos dois casos, um relatório já conferido pelo cliente mudaria de valor sem
 * que nenhum dado tivesse sido alterado.
 *
 * A gravação acontece **uma única vez**, na implantação, por `prisma/seed.ts`.
 * Alterá-la depois exige intervenção técnica deliberada — que é exatamente o
 * atrito que se quer.
 * =============================================================================
 */

import { prisma } from './client'

/**
 * Lê a data de corte.
 *
 * Devolve `null` quando ainda não foi registrada — estado normal em
 * homologação e antes da entrada em produção. Quem consome precisa tratar o
 * nulo: sem data de corte, não há aviso de lançamento retroativo a dar, e o
 * lançamento simplesmente segue (RN-135).
 *
 * Sem escopo de filial de propósito: a data de corte é da instalação inteira,
 * não de uma unidade. Ela marca quando o sistema passou a ser a fonte de
 * verdade, e isso aconteceu para todas as unidades ao mesmo tempo.
 */
export async function findCutoffDate(): Promise<Date | null> {
  const record = await prisma.cutoffDate.findFirst({
    orderBy: { recordedAt: 'asc' },
    select: { date: true },
  })

  return record?.date ?? null
}
