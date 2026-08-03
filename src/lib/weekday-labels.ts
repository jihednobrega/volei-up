import type { Weekday } from '@prisma/client'

/**
 * Rótulos e trechos de rota dos dias da semana.
 *
 * Separação deliberada: o **código** fala inglês (`THURSDAY`), a **interface**
 * fala português (`Quinta-feira`), e a **rota** usa o valor em inglês, em
 * minúsculas (`thursday`).
 *
 * A rota em inglês evita acento e cedilha em URL, que geram codificação
 * percentual ilegível ao serem copiadas.
 */

export const WEEKDAY_LABEL: Readonly<Record<Weekday, string>> = {
  MONDAY: 'Segunda-feira',
  TUESDAY: 'Terça-feira',
  WEDNESDAY: 'Quarta-feira',
  THURSDAY: 'Quinta-feira',
  FRIDAY: 'Sexta-feira',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
}

/** Rótulo curto, para os botões de seleção de dias. */
export const WEEKDAY_SHORT: Readonly<Record<Weekday, string>> = {
  MONDAY: 'Seg',
  TUESDAY: 'Ter',
  WEDNESDAY: 'Qua',
  THURSDAY: 'Qui',
  FRIDAY: 'Sex',
  SATURDAY: 'Sáb',
  SUNDAY: 'Dom',
}

/** Ordem de exibição: segunda a domingo, como uma agenda brasileira. */
export const WEEKDAY_ORDER: readonly Weekday[] = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
]

/** Ordena um conjunto de dias na ordem da semana. */
export function sortWeekdays(days: readonly Weekday[]): Weekday[] {
  return [...days].sort(
    (a, b) => WEEKDAY_ORDER.indexOf(a) - WEEKDAY_ORDER.indexOf(b),
  )
}

/** Converte para o trecho de rota: `THURSDAY` → `thursday`. */
export function weekdayToSlug(weekday: Weekday): string {
  return weekday.toLowerCase()
}

/** Converte o trecho de rota de volta. Devolve `null` se não reconhecer. */
export function slugToWeekday(slug: string): Weekday | null {
  const found = WEEKDAY_ORDER.find((day) => day.toLowerCase() === slug.toLowerCase())
  return found ?? null
}

/** Lista de dias em texto, para mensagens: "Terça-feira e Quinta-feira". */
export function formatWeekdayList(days: readonly Weekday[]): string {
  const labels = sortWeekdays(days).map((day) => WEEKDAY_LABEL[day])
  if (labels.length <= 1) return labels[0] ?? ''
  return `${labels.slice(0, -1).join(', ')} e ${labels[labels.length - 1]}`
}
