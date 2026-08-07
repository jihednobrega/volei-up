/**
 * Núcleo de calendário — INV-05.
 *
 * "Hoje" e "dia da semana" são sempre resolvidos no fuso da escola
 * (America/Sao_Paulo), independentemente do fuso do dispositivo ou do
 * servidor. Sem isso, o professor às 21h de uma terça poderia ver a lista
 * de quarta, porque o servidor está em UTC.
 *
 * AUSÊNCIA DELIBERADA: nenhuma função lê o relógio. Quem precisa de "agora"
 * injeta a data como parâmetro (RN-44). É o que torna todo cálculo temporal
 * determinístico e testável — sem isso, "quem vence hoje" seria impossível
 * de testar de forma confiável.
 */

import { TZDate } from '@date-fns/tz'
import type { Weekday } from '@prisma/client'

/** Fuso da escola. Único ponto onde a constante existe. */
export const SCHOOL_TIMEZONE = 'America/Sao_Paulo' as const

/** Mês de referência de uma cobrança. Ano e mês, sem dia. */
export interface ReferenceMonth {
  readonly year: number
  /** 1 a 12. */
  readonly month: number
}

/** Intervalo fechado de datas. */
export interface DateRange {
  readonly start: Date
  readonly end: Date
}

const WEEKDAY_BY_INDEX: readonly Weekday[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
] as const

/**
 * "Hoje", resolvido no fuso da escola e normalizado para meio-dia UTC — o
 * mesmo formato que `resolveDueDate` e `startOfMonth` esperam ao comparar
 * datas por dia de calendário, em vez de por instante (INV-05).
 *
 * ⚠️ Sem isso, código que compara `new Date()` bruto contra um dia de
 * vencimento usa o dia **UTC** do instante. Entre 21h e 23h59 no horário de
 * Brasília, o dia UTC já virou amanhã — e um vencimento de hoje some da
 * lista "Vencimentos de hoje" justamente à noite, quando o dono costuma
 * lançar o pagamento que recebeu na quadra.
 */
export function todayInSchoolTimezone(now: Date = new Date()): Date {
  const zoned = new TZDate(now, SCHOOL_TIMEZONE)
  return new Date(Date.UTC(zoned.getFullYear(), zoned.getMonth(), zoned.getDate(), 12, 0, 0, 0))
}

/** Dia da semana de uma data, no fuso da escola. */
export function weekdayOf(date: Date): Weekday {
  const index = new TZDate(date, SCHOOL_TIMEZONE).getDay()
  // O índice sempre cai em 0..6; a asserção existe apenas para o
  // `noUncheckedIndexedAccess` do TypeScript.
  return WEEKDAY_BY_INDEX[index] as Weekday
}

/** Mês de referência de uma data, no fuso da escola. */
export function referenceMonthOf(date: Date): ReferenceMonth {
  const zoned = new TZDate(date, SCHOOL_TIMEZONE)
  return { year: zoned.getFullYear(), month: zoned.getMonth() + 1 }
}

/**
 * Quantidade de dias de um mês. Trata anos bissextos.
 */
export function daysInMonth({ year, month }: ReferenceMonth): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/**
 * Resolve um dia de vencimento para uma data existente naquele mês.
 *
 * Vencimento no dia 31 em fevereiro cai no último dia do mês (RN-45).
 * Sem esta regra, um aluno com vencimento em 31 simplesmente nunca venceria
 * em fevereiro, abril, junho, setembro e novembro.
 */
export function resolveDayOfMonth(day: number, month: ReferenceMonth): Date {
  const lastDay = daysInMonth(month)
  const safeDay = Math.min(Math.max(day, 1), lastDay)
  return new TZDate(
    month.year,
    month.month - 1,
    safeDay,
    0,
    0,
    0,
    SCHOOL_TIMEZONE,
  )
}

/**
 * Indica se um dia de vencimento cai na data de referência.
 *
 * Usa `resolveDayOfMonth`, de modo que vencimento 31 é considerado devido
 * no dia 28 de fevereiro.
 */
export function isDueOn(dueDay: number, reference: Date): boolean {
  const month = referenceMonthOf(reference)
  const due = resolveDayOfMonth(dueDay, month)
  const zonedReference = new TZDate(reference, SCHOOL_TIMEZONE)
  return due.getDate() === zonedReference.getDate()
}

/** Início e fim de um mês de referência, no fuso da escola. */
export function monthRange(month: ReferenceMonth): DateRange {
  const start = new TZDate(month.year, month.month - 1, 1, 0, 0, 0, SCHOOL_TIMEZONE)
  const end = new TZDate(
    month.year,
    month.month - 1,
    daysInMonth(month),
    23,
    59,
    59,
    SCHOOL_TIMEZONE,
  )
  return { start, end }
}

/**
 * Normaliza um intervalo informado pelo usuário.
 *
 * Se as datas vierem invertidas, são trocadas — o relatório não deve falhar
 * porque o dono escolheu as datas fora de ordem. Garante sempre
 * `start <= end`.
 */
export function normalizeRange(a: Date, b: Date): DateRange {
  return a.getTime() <= b.getTime() ? { start: a, end: b } : { start: b, end: a }
}

/** Compara dois meses de referência. Negativo, zero ou positivo. */
export function compareMonths(a: ReferenceMonth, b: ReferenceMonth): number {
  return a.year !== b.year ? a.year - b.year : a.month - b.month
}
