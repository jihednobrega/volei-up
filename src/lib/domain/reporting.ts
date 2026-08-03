/**
 * =============================================================================
 * NÚCLEO DE RELATÓRIOS — U4
 * =============================================================================
 *
 * Camada de domínio: funções puras, sem E/S e sem leitura de relógio (D-02).
 *
 * ⚠️ A unidade adota **visão de competência** (Q5=B): a mensalidade conta no
 * mês que ela cobre, não no mês em que o dinheiro entrou. Com duas exceções,
 * ambas registradas em `attributionMonth`.
 * =============================================================================
 */

import type { Cents } from './money'
import { isReversed, monthKey, startOfMonth } from './payment'

export type AttributableType = 'MONTHLY_FEE' | 'ENROLLMENT_FEE'

/** Projeção mínima de pagamento para atribuição e somatória. */
export interface AttributablePayment {
  readonly type: AttributableType
  readonly amount: Cents
  readonly paidAt: Date
  readonly referenceMonth?: Date | null | undefined
  readonly reversedAt?: Date | null | undefined
}

/** Pagamento com a turma, para a receita por turma. */
export interface ClassPayment extends AttributablePayment {
  readonly classId: string
}

// =============================================================================
// A FUNÇÃO QUE CONCENTRA A DECISÃO DA UNIDADE
// =============================================================================

/**
 * Responde: **em qual mês este pagamento aparece?**
 *
 * ---------------------------------------------------------------------------
 * AS DUAS EXCEÇÕES VÊM ANTES DA REGRA GERAL, E ISSO NÃO É ESTÉTICA
 * ---------------------------------------------------------------------------
 *
 * 1. **Taxa de matrícula → mês do recebimento** (RN-157)
 *
 *    A taxa **não tem** mês de referência (RN-109): ela cobre a entrada na
 *    escola, não um mês. Avaliá-la pela regra geral devolveria nulo, e ela
 *    sumiria de todos os relatórios — contrariando a US-11, que exige que a
 *    taxa seja contabilizada como receita.
 *
 * 2. **Mês anterior à data de corte → mês do corte** (RN-158)
 *
 *    Precisa vir antes da regra geral pelo mesmo motivo: a regra geral
 *    devolveria março, e afirmar algo sobre março é o que o INV-07 proíbe —
 *    aquele mês ficou nas planilhas.
 *
 *    Agrupar no mês do corte preserva o invariante sem esconder receita: o
 *    dinheiro entrou de verdade e precisa aparecer em algum lugar.
 *
 * Sem data de corte registrada — homologação, antes da produção — a segunda
 * exceção é ignorada. O sistema não inventa uma fronteira que ainda não existe.
 */
export function attributionMonth(
  payment: AttributablePayment,
  cutoff: Date | null,
): Date {
  // Exceção 1 — a taxa não cobre mês nenhum.
  if (payment.type === 'ENROLLMENT_FEE') {
    return startOfMonth(payment.paidAt)
  }

  const reference =
    payment.referenceMonth === null || payment.referenceMonth === undefined
      ? startOfMonth(payment.paidAt)
      : startOfMonth(payment.referenceMonth)

  // Exceção 2 — o que veio de antes do sistema.
  if (cutoff !== null && reference.getTime() < startOfMonth(cutoff).getTime()) {
    return startOfMonth(cutoff)
  }

  return reference
}

/** Indica se o pagamento foi reagrupado por ser anterior ao corte (RN-158). */
export function isBackdatedSettlement(
  payment: AttributablePayment,
  cutoff: Date | null,
): boolean {
  if (cutoff === null) return false
  if (payment.type === 'ENROLLMENT_FEE') return false

  const reference =
    payment.referenceMonth === null || payment.referenceMonth === undefined
      ? startOfMonth(payment.paidAt)
      : startOfMonth(payment.referenceMonth)

  return reference.getTime() < startOfMonth(cutoff).getTime()
}

// =============================================================================
// Somatórias
// =============================================================================

/** Pagamentos que contam: não estornados (RN-159). */
function countable<T extends AttributablePayment>(payments: readonly T[]): readonly T[] {
  return payments.filter((payment) => !isReversed(payment))
}

/** Indica se o pagamento pertence ao período, pela sua atribuição. */
export function belongsToPeriod(
  payment: AttributablePayment,
  from: Date,
  to: Date,
  cutoff: Date | null,
): boolean {
  const month = attributionMonth(payment, cutoff).getTime()
  return month >= startOfMonth(from).getTime() && month <= startOfMonth(to).getTime()
}

/** Receita do período, por atribuição — RN-156 a RN-159. */
export function revenueInPeriod(
  payments: readonly AttributablePayment[],
  from: Date,
  to: Date,
  cutoff: Date | null,
): Cents {
  return countable(payments)
    .filter((payment) => belongsToPeriod(payment, from, to, cutoff))
    .reduce((total, payment) => total + payment.amount, 0)
}

/**
 * Receita por turma no período — RN-160.
 *
 * ⚠️ Soma **pagamentos**, nunca preço de tabela × quantidade de alunos. É o
 * critério de aceite literal da US-17: uma turma com bolsistas e descontos
 * gera menos que a multiplicação sugeriria, e é o valor real que interessa.
 *
 * Recebe a lista de turmas para que uma **turma sem receita apareça com zero**
 * em vez de sumir. Sumir faria o dono achar que a turma deixou de existir;
 * zero é informação — ninguém pagou.
 */
export function revenueByClass(
  payments: readonly ClassPayment[],
  classIds: readonly string[],
  from: Date,
  to: Date,
  cutoff: Date | null,
): ReadonlyMap<string, Cents> {
  const totals = new Map<string, Cents>()

  for (const classId of classIds) {
    totals.set(classId, 0)
  }

  for (const payment of countable(payments)) {
    if (!belongsToPeriod(payment, from, to, cutoff)) continue
    totals.set(payment.classId, (totals.get(payment.classId) ?? 0) + payment.amount)
  }

  return totals
}

/** Receita reagrupada de períodos anteriores ao corte, exibida em linha própria. */
export function backdatedRevenue(
  payments: readonly AttributablePayment[],
  from: Date,
  to: Date,
  cutoff: Date | null,
): Cents {
  return countable(payments)
    .filter(
      (payment) =>
        isBackdatedSettlement(payment, cutoff) && belongsToPeriod(payment, from, to, cutoff),
    )
    .reduce((total, payment) => total + payment.amount, 0)
}

// =============================================================================
// Comparação e isentos
// =============================================================================

export interface PeriodFigures {
  readonly income: Cents
  readonly spent: Cents
  readonly result: Cents
}

export interface PeriodComparison {
  readonly current: PeriodFigures
  readonly previous: PeriodFigures
  readonly incomeDelta: Cents
  readonly resultDelta: Cents
}

/**
 * Compara dois períodos — RN-164.
 *
 * A diferença é absoluta, em centavos. **Não há percentual**: variação
 * percentual sobre base zero é infinita ou indefinida, e o primeiro mês de uso
 * tem base zero em tudo.
 */
export function comparePeriods(
  current: PeriodFigures,
  previous: PeriodFigures,
): PeriodComparison {
  return {
    current,
    previous,
    incomeDelta: current.income - previous.income,
    resultDelta: current.result - previous.result,
  }
}

/** Matrícula isenta no mês, para a contagem da RN-165. */
export interface ExemptCandidate {
  readonly studentName: string
  readonly className: string
  readonly amountInForce: Cents
}

/**
 * Alunos isentos — RN-165.
 *
 * Devolve contagem **e lista** (Q7=B): o número sozinho não permite ação, e a
 * lista responde à pergunta seguinte sem outro toque.
 *
 * ⚠️ **Não existe cálculo de "quanto deixou de ser arrecadado"** (RN-166).
 * Esse número pressupõe que o aluno isento pagaria se não fosse isento, o que
 * muitas vezes é falso — sem a bolsa, ele não estaria na escola. Um número que
 * induz à conclusão errada é pior que número nenhum.
 */
export function countExempt(
  candidates: readonly ExemptCandidate[],
): { readonly total: number; readonly students: readonly ExemptCandidate[] } {
  const exempt = candidates.filter((candidate) => candidate.amountInForce <= 0)
  return { total: exempt.length, students: exempt }
}

/** Chave de mês, reexportada para uso conjunto com `attributionMonth`. */
export { monthKey }
