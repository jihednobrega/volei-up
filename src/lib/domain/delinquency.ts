/**
 * =============================================================================
 * NÚCLEO DE INADIMPLÊNCIA — U4
 * =============================================================================
 *
 * Camada de domínio: funções puras, sem E/S e sem leitura de relógio (D-02).
 *
 * ⚠️ Reaproveita `settlementOf` da U3 sem reimplementar. Uma segunda regra de
 * "quem está em dia" que discordasse da primeira seria o pior defeito
 * possível: duas telas do mesmo sistema afirmando coisas opostas sobre a mesma
 * família.
 * =============================================================================
 */

import type { Cents } from './money'
import { resolveDueDate } from './billing'
import { monthKey, monthsBetween, settlementOf, startOfMonth, type PaymentRecord } from './payment'

export interface PendingMonth {
  readonly month: Date
  readonly amountInForce: Cents
  readonly received: Cents
  readonly remaining: Cents
}

/** Projeção mínima de matrícula para o cálculo de pendência. */
export interface DelinquencyCandidate {
  readonly active: boolean
  readonly startedAt: Date
  readonly endedAt?: Date | null | undefined
  readonly dueDay: number
}

/**
 * Indica se o vencimento daquele mês já passou — RN-167.
 *
 * A pendência começa **no dia seguinte** ao vencimento. No próprio dia a
 * pessoa ainda tem o dia inteiro para pagar, e marcá-la como inadimplente às
 * 8h da manhã produziria uma lista que o dono aprenderia a desconsiderar.
 */
export function isOverdue(month: Date, dueDay: number, reference: Date): boolean {
  const due = resolveDueDate(month, dueDay)
  return reference.getTime() > endOfDay(due).getTime()
}

/**
 * Meses pendentes de uma matrícula.
 *
 * Ordem das exclusões, cada uma antes da seguinte:
 *
 *   0. mês posterior ao encerramento -> nem é gerado (RN-169)
 *   1. mês anterior à data de corte  -> fora (RN-171)
 *   2. valor em vigor zero           -> fora (RN-168, isento)
 *   3. vencimento ainda não passou   -> fora (RN-167)
 *   4. mês quitado                   -> fora
 *   5. o que sobra                   -> pendente, com o quanto falta (RN-170)
 *
 * ⚠️ A isenção é avaliada **mês a mês**, não pela matrícula (Q3=A). Um aluno
 * com bolsa em julho e mensalidade em agosto tem julho fora e agosto dentro —
 * consequência direta da D-22, que já deriva a situação mês a mês.
 */
export function pendingMonths(
  enrollment: DelinquencyCandidate,
  paymentsByMonth: ReadonlyMap<string, readonly PaymentRecord[]>,
  amountInForceAt: (month: Date) => Cents,
  cutoff: Date | null,
  reference: Date,
): readonly PendingMonth[] {
  const last = enrollment.endedAt ?? reference
  const pending: PendingMonth[] = []

  for (const month of monthsBetween(enrollment.startedAt, last)) {
    // 1 — o que ficou nas planilhas não gera pendência.
    if (cutoff !== null && month.getTime() < startOfMonth(cutoff).getTime()) continue

    // ⚠️ A exclusão da matrícula encerrada (RN-169) **não é uma condição
    // aqui**: ela está no limite do laço. `monthsBetween` percorre de
    // `startedAt` até `last`, e `last` já é a data de encerramento quando ela
    // existe — nenhum mês posterior é gerado.
    //
    // Uma verificação a mais seria ramo que nenhum teste alcança, e ramo
    // inalcançável esconde lacuna real de cobertura atrás de número bonito.
    // A propriedade P-12 verifica a garantia pelo resultado.

    // 2 — isento naquele mês.
    const amountInForce = amountInForceAt(month)
    if (amountInForce <= 0) continue

    // 3 — ainda dentro do prazo.
    if (!isOverdue(month, enrollment.dueDay, reference)) continue

    const payments = paymentsByMonth.get(monthKey(month)) ?? []

    // 4 e 5 — quitado sai; parcial e em aberto ficam.
    if (settlementOf(payments, amountInForce) === 'SETTLED') continue

    const received = payments
      .filter((payment) => payment.reversedAt === null || payment.reversedAt === undefined)
      .reduce((total, payment) => total + payment.amount, 0)

    pending.push({
      month,
      amountInForce,
      received,
      remaining: amountInForce - received,
    })
  }

  return pending
}

/**
 * Ordena pendências pelo mês mais antigo — RN-172.
 *
 * O que está atrasado há mais tempo é o que mais acumula, e é onde o dono
 * precisa agir primeiro.
 */
export function sortByOldest(
  pending: readonly { readonly month: Date }[],
): readonly { readonly month: Date }[] {
  return [...pending].sort((a, b) => a.month.getTime() - b.month.getTime())
}

/** Fim do dia da data informada, em UTC. */
function endOfDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999),
  )
}
