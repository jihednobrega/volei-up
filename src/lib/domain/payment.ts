/**
 * =============================================================================
 * NÚCLEO DE PAGAMENTO — U3
 * =============================================================================
 *
 * Camada de domínio: funções puras, sem E/S e **sem leitura de relógio**. Toda
 * data de referência é parâmetro (D-02).
 *
 * ⚠️ AUSÊNCIA DELIBERADA: não existe função que grave ou leia uma "situação"
 * de pagamento. Quitado, parcial e em aberto são **sempre calculados** a partir
 * dos pagamentos e do valor em vigor (RN-110).
 *
 * Quem procurar por um campo `status` está prestes a introduzir o erro mais
 * caro desta unidade: um valor correto no instante da gravação e errado depois
 * de todo evento posterior — um estorno, um complemento, uma alteração de
 * mensalidade com vigência no mês seguinte.
 * =============================================================================
 */

import type { Cents } from './money'

/** Situação de uma matrícula num mês de referência (RN-111 a RN-113). */
export type Settlement = 'SETTLED' | 'PARTIAL' | 'OPEN'

export type PaymentKind = 'MONTHLY_FEE' | 'ENROLLMENT_FEE'

/** Projeção mínima de pagamento consumida por estas funções. */
export interface PaymentRecord {
  readonly amount: Cents
  readonly reversedAt?: Date | null | undefined
}

/** Pagamento com o tipo, para as regras da taxa de matrícula. */
export interface TypedPaymentRecord extends PaymentRecord {
  readonly type: PaymentKind
}

// =============================================================================
// Estorno
// =============================================================================

/** RN-121: pagamento estornado sai das somatórias, mas continua no histórico. */
export function isReversed(payment: PaymentRecord): boolean {
  return payment.reversedAt !== undefined && payment.reversedAt !== null
}

/** Filtra os que contam para dinheiro. É o filtro que antecede toda soma. */
export function activePayments<T extends PaymentRecord>(
  payments: readonly T[],
): readonly T[] {
  return payments.filter((payment) => !isReversed(payment))
}

// =============================================================================
// Somatória — INV-04
// =============================================================================

/**
 * Total recebido, em centavos.
 *
 * ⚠️ Soma **apenas os ativos**. Passar a lista crua incluiria estornos e
 * inflaria a receita do período — que é exatamente o número que o cliente
 * confere no fim do mês.
 */
export function totalReceived(payments: readonly PaymentRecord[]): Cents {
  return activePayments(payments).reduce((total, payment) => total + payment.amount, 0)
}

// =============================================================================
// Situação do mês — A FUNÇÃO CENTRAL DA UNIDADE (RN-110)
// =============================================================================

/**
 * Deriva a situação de uma matrícula num mês de referência.
 *
 * ---------------------------------------------------------------------------
 * ⚠️ O PARÂMETRO QUE É FÁCIL ERRAR
 * ---------------------------------------------------------------------------
 * `amountInForce` deve ser o valor vigente **no mês de referência**, obtido com
 * `amountInForce(matrícula, primeiro dia daquele mês)` — nunca o valor de hoje.
 *
 * Se a mensalidade subiu de R$ 150,00 para R$ 180,00 em abril, março continua
 * devendo R$ 150,00. Comparar março com o valor de abril marcaria março como
 * parcial **para sempre**, e a família seria cobrada de uma diferença que
 * nunca existiu.
 *
 * Um teste de exemplo com dados fixos passaria sem notar. A propriedade P-06
 * existe exatamente para isso.
 *
 * ---------------------------------------------------------------------------
 * ⚠️ A ORDEM DOS RAMOS TAMBÉM É REGRA
 * ---------------------------------------------------------------------------
 * `OPEN` é decidido **antes** da comparação numérica.
 *
 * Sem isso, uma matrícula isenta — valor em vigor zero (RN-78) — e sem
 * pagamento algum satisfaria `0 >= 0` e seria classificada como quitada. Um
 * mês em aberto viraria pago por aritmética, e sumiria da lista de pendências.
 */
export function settlementOf(
  paymentsOfMonth: readonly PaymentRecord[],
  amountInForce: Cents,
): Settlement {
  const active = activePayments(paymentsOfMonth)

  // Antes de qualquer conta. Ver o parágrafo acima.
  if (active.length === 0) return 'OPEN'

  const received = totalReceived(active)

  if (received >= amountInForce) return 'SETTLED'
  return 'PARTIAL'
}

/**
 * Quanto falta para quitar o mês (RN-112).
 *
 * Nunca negativo: pagar a mais não gera crédito no sistema — o dono acerta
 * isso com a família fora dele.
 */
export function remainingFor(
  paymentsOfMonth: readonly PaymentRecord[],
  amountInForce: Cents,
): Cents {
  const missing = amountInForce - totalReceived(paymentsOfMonth)
  return missing > 0 ? missing : 0
}

// =============================================================================
// Mês de referência
// =============================================================================

/** RN-108, RN-109: só a mensalidade cobre um mês; a taxa cobre a entrada. */
export function requiresReferenceMonth(type: PaymentKind): boolean {
  return type === 'MONTHLY_FEE'
}

/**
 * Primeiro mês em aberto de uma matrícula (Q2=B).
 *
 * Percorre do início da matrícula até o mês de referência, devolvendo o
 * primeiro que não estiver quitado. Devolve `null` quando está tudo em dia.
 *
 * É o que faz o lançamento rápido acertar quem está atrasado sem o dono
 * pensar: quem para o dono na quadra costuma ser justamente quem deve.
 *
 * ⚠️ `amountInForceAt` é função, não valor: cada mês pode ter tido um valor
 * diferente, e resolver isso com um único número reintroduziria o erro que a
 * `settlementOf` toma o cuidado de evitar.
 */
export function firstOpenMonth(
  startedAt: Date,
  reference: Date,
  paymentsByMonth: ReadonlyMap<string, readonly PaymentRecord[]>,
  amountInForceAt: (month: Date) => Cents,
): Date | null {
  for (const month of monthsBetween(startedAt, reference)) {
    const key = monthKey(month)
    const payments = paymentsByMonth.get(key) ?? []

    if (settlementOf(payments, amountInForceAt(month)) !== 'SETTLED') {
      return month
    }
  }

  return null
}

/** Chave estável de um mês: `2026-03`. Usada para agrupar pagamentos. */
export function monthKey(month: Date): string {
  const year = String(month.getUTCFullYear()).padStart(4, '0')
  const value = String(month.getUTCMonth() + 1).padStart(2, '0')
  return `${year}-${value}`
}

/** Primeiro dia do mês da data informada, em UTC. */
export function startOfMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 12, 0, 0, 0))
}

/**
 * Meses do intervalo, inclusive as duas pontas.
 *
 * Devolve lista vazia se o início for posterior ao fim — matrícula que começa
 * no futuro não tem mês em aberto.
 */
export function monthsBetween(from: Date, to: Date): readonly Date[] {
  const first = startOfMonth(from)
  const last = startOfMonth(to)

  if (first.getTime() > last.getTime()) return []

  const months: Date[] = []
  const cursor = new Date(first)

  while (cursor.getTime() <= last.getTime()) {
    months.push(new Date(cursor))
    cursor.setUTCMonth(cursor.getUTCMonth() + 1)
  }

  return months
}

// =============================================================================
// Taxa de matrícula — RN-114
// =============================================================================

/**
 * Indica se a matrícula já teve taxa registrada.
 *
 * ⚠️ Verifica por **tipo**, não por mês. A taxa não tem mês de referência
 * (RN-109), então ela escapa por construção da verificação de repetição da
 * RN-118, que é por matrícula e mês.
 *
 * Uma taxa estornada não conta: se o dono estornou, a taxa pode ser lançada
 * de novo.
 */
export function hasEnrollmentFee(payments: readonly TypedPaymentRecord[]): boolean {
  return activePayments(payments).some((payment) => payment.type === 'ENROLLMENT_FEE')
}

// =============================================================================
// Data de corte — INV-07, RN-135
// =============================================================================

/**
 * Indica se o mês de referência é anterior à data de corte.
 *
 * **Derivado, não armazenado.** Não há campo a gravar nem a manter em
 * sincronia: a resposta muda sozinha se a data de corte for corrigida.
 *
 * A comparação é por mês, não por dia. Um pagamento referente a março com data
 * de corte em 15 de março é anterior ao corte: março inteiro ficou na planilha.
 */
export function isBeforeCutoff(referenceMonth: Date, cutoff: Date): boolean {
  return startOfMonth(referenceMonth).getTime() < startOfMonth(cutoff).getTime()
}
