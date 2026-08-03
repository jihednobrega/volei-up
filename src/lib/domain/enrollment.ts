/**
 * Regras de matrícula — RN-73 a RN-91.
 *
 * =============================================================================
 * ENTIDADE CENTRAL DO SISTEMA
 * =============================================================================
 *
 * Garante três invariantes:
 *   INV-01  a matrícula carrega os dias escolhidos
 *   INV-02  o valor mensal pertence à matrícula, não ao aluno nem à turma
 *   INV-03  o dia de vencimento pertence à matrícula
 *
 * Cinco componentes dependem dela. Um erro aqui se propaga para a lista de
 * chamada, a cobrança, a inadimplência e os relatórios.
 * =============================================================================
 *
 * Camada de domínio: funções puras. A data de referência é sempre parâmetro.
 */

import { TZDate } from '@date-fns/tz'
import type { Weekday } from '@prisma/client'
import { SCHOOL_TIMEZONE } from './calendar'
import type { Cents } from './money'
import { priceFor, type PriceTier } from './class'

/** Estado de valor de uma matrícula, para derivação do valor em vigor. */
export interface AmountState {
  readonly monthlyAmount: Cents
  readonly nextAmount?: Cents | null | undefined
  readonly nextAmountEffectiveFrom?: Date | null | undefined
}

// =============================================================================
// INV-01 — dias
// =============================================================================

/**
 * Verifica que todo dia escolhido existe na turma (RN-73).
 *
 * ⚠️ É a primeira regra a validar numa matrícula. Sem ela, um aluno poderia
 * ser matriculado numa quinta-feira em que a turma não funciona — e
 * simplesmente nunca apareceria em lista nenhuma, sem ninguém entender por quê.
 */
export function daysBelongToClass(
  chosenDays: readonly Weekday[],
  classDays: readonly Weekday[],
): boolean {
  if (chosenDays.length === 0) return false
  const available = new Set(classDays)
  return chosenDays.every((day) => available.has(day))
}

/** Ao menos um dia é obrigatório (RN-75). Matrícula sem dia não existe. */
export function hasAtLeastOneDay(days: readonly Weekday[]): boolean {
  return days.length > 0
}

/**
 * Indica se a matrícula inclui um dia da semana.
 *
 * **É a formulação da regra central do sistema.** O aluno aparece na lista de
 * um dia se e somente se esta função devolver verdadeiro.
 */
export function trainsOnDay(enrollmentDays: readonly Weekday[], day: Weekday): boolean {
  return enrollmentDays.includes(day)
}

// =============================================================================
// INV-02 — valor
// =============================================================================

/** Valor sugerido pela tabela da turma, conforme a quantidade de dias (RN-76). */
export function suggestedAmount(
  table: readonly PriceTier[],
  chosenDays: readonly Weekday[],
): Cents | null {
  return priceFor(table, chosenDays.length)
}

/** Valor de matrícula nunca é negativo (RN-79). */
export function isValidAmount(amount: Cents): boolean {
  return Number.isInteger(amount) && amount >= 0
}

/** Valor zero significa bolsa integral (RN-78). Não gera vencimento. */
export function isExempt(amount: Cents): boolean {
  return amount === 0
}

/**
 * Valor em vigor na data de referência — RN-87.
 *
 * =============================================================================
 * ⚠️ DERIVAÇÃO, NÃO PROMOÇÃO
 * =============================================================================
 *
 * Não existe rotina que promova `nextAmount` a `monthlyAmount` na virada do
 * mês. O valor em vigor é sempre calculado aqui.
 *
 * Uma tarefa agendada poderia falhar, atrasar ou executar duas vezes — e o
 * valor cobrado passaria a depender de infraestrutura em vez de regra.
 * Derivando, a resposta é idêntica em qualquer momento e verificável por
 * propriedade.
 * =============================================================================
 */
export function amountInForce(state: AmountState, reference: Date): Cents {
  const { nextAmount, nextAmountEffectiveFrom } = state

  if (
    nextAmount !== undefined &&
    nextAmount !== null &&
    nextAmountEffectiveFrom !== undefined &&
    nextAmountEffectiveFrom !== null &&
    nextAmountEffectiveFrom.getTime() <= reference.getTime()
  ) {
    return nextAmount
  }

  return state.monthlyAmount
}

/**
 * Data em que um novo valor passa a vigorar — RN-86, RN-90.
 *
 * Sempre o **primeiro dia do mês seguinte** ao da alteração. É a regra que o
 * dono consegue explicar ao responsável numa conversa de WhatsApp: *"muda no
 * mês que vem"*.
 *
 * Cálculo proporcional seria matematicamente justo e operacionalmente
 * confuso — geraria valores quebrados que ele teria que justificar aluno por
 * aluno.
 */
export function nextEffectiveDate(changedAt: Date): Date {
  const zoned = new TZDate(changedAt, SCHOOL_TIMEZONE)
  return new TZDate(zoned.getFullYear(), zoned.getMonth() + 1, 1, 0, 0, 0, SCHOOL_TIMEZONE)
}

/**
 * Indica se há valor pendente aguardando vigência.
 *
 * Alimenta o aviso de interface *"o novo valor passa a valer em 1º de abril"*
 * (RN-91). Sem esse aviso, o dono altera o valor, espera a cobrança do mês
 * mudar, e não entende por que não mudou.
 */
export function hasPendingAmount(state: AmountState, reference: Date): boolean {
  const { nextAmount, nextAmountEffectiveFrom } = state
  return (
    nextAmount !== undefined &&
    nextAmount !== null &&
    nextAmountEffectiveFrom !== undefined &&
    nextAmountEffectiveFrom !== null &&
    nextAmountEffectiveFrom.getTime() > reference.getTime()
  )
}

// =============================================================================
// INV-03 — vencimento
// =============================================================================

/** Dia de vencimento válido: 1 a 31 (RN-80). */
export function isValidDueDay(day: number): boolean {
  return Number.isInteger(day) && day >= 1 && day <= 31
}

// =============================================================================
// Ciclo de vida
// =============================================================================

/** Encerramento não pode ser anterior ao início (RN-84). */
export function canEndOn(startedAt: Date, endedAt: Date): boolean {
  return endedAt.getTime() >= startedAt.getTime()
}

/**
 * Indica se a matrícula está vigente na data de referência.
 *
 * Uma matrícula com início futuro não aparece em lista alguma antes da data
 * de início (RN-99) — o dono pode cadastrar hoje um aluno que começa mês que
 * vem.
 */
export function isInForceOn(
  enrollment: {
    readonly active: boolean
    readonly startedAt: Date
    readonly endedAt?: Date | null | undefined
  },
  reference: Date,
): boolean {
  if (!enrollment.active) return false
  if (enrollment.startedAt.getTime() > reference.getTime()) return false

  const { endedAt } = enrollment
  if (endedAt !== undefined && endedAt !== null && endedAt.getTime() < reference.getTime()) {
    return false
  }

  return true
}

/**
 * Detecta conflito de horário entre matrículas — RN-83.
 *
 * ⚠️ Devolve os conflitos para que a interface **avise**, não para bloquear.
 *
 * O dono sabe coisas que o sistema não sabe: treino extra, reposição, quadra
 * diferente. Ser impedido por uma regra que ele não pode contornar é o tipo
 * de coisa que faz alguém abandonar o sistema e voltar para a planilha.
 */
export function findScheduleConflicts(
  chosenDays: readonly Weekday[],
  chosenSchedule: string,
  existing: readonly {
    readonly classId: string
    readonly className: string
    readonly schedule: string
    readonly days: readonly Weekday[]
  }[],
): { readonly classId: string; readonly className: string; readonly days: Weekday[] }[] {
  const chosen = new Set(chosenDays)

  return existing
    .filter((item) => item.schedule === chosenSchedule)
    .map((item) => ({
      classId: item.classId,
      className: item.className,
      days: item.days.filter((day) => chosen.has(day)),
    }))
    .filter((item) => item.days.length > 0)
}
