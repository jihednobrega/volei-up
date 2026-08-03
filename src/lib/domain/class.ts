/**
 * Regras de turma — RN-63 a RN-72.
 *
 * Camada de domínio: funções puras, sem E/S.
 */

import type { Weekday } from '@prisma/client'
import type { Cents } from './money'

/** Uma linha da tabela de preços: quantidade de dias e valor mensal. */
export interface PriceTier {
  readonly dayCount: number
  readonly amount: Cents
}

export const MIN_CLASS_DAYS = 1
export const MAX_CLASS_DAYS = 7

/**
 * Valida os dias de funcionamento da turma (RN-64).
 *
 * De 1 a 7, sem repetição. A repetição já é impedida pela chave composta no
 * banco; a verificação aqui existe para dar mensagem antes de tentar gravar.
 */
export function areValidClassDays(days: readonly Weekday[]): boolean {
  if (days.length < MIN_CLASS_DAYS || days.length > MAX_CLASS_DAYS) return false
  return new Set(days).size === days.length
}

/**
 * Resolve o preço para uma quantidade de dias (RN-71).
 *
 * Devolve `null` quando a quantidade não tem linha na tabela — e nesse caso a
 * combinação **não pode ser contratada**. Devolver zero seria pior: uma
 * matrícula sem preço definido viraria silenciosamente uma isenção.
 */
export function priceFor(table: readonly PriceTier[], dayCount: number): Cents | null {
  const tier = table.find((row) => row.dayCount === dayCount)
  return tier === undefined ? null : tier.amount
}

/**
 * Verifica se a tabela cobre todas as quantidades contratáveis da turma.
 *
 * Uma turma que funciona em 3 dias precisa de preços para 1, 2 e 3 — o aluno
 * pode escolher qualquer subconjunto.
 */
export function priceTableCovers(
  table: readonly PriceTier[],
  classDayCount: number,
): boolean {
  for (let dayCount = 1; dayCount <= classDayCount; dayCount++) {
    if (priceFor(table, dayCount) === null) return false
  }
  return true
}

/** Quantidades que ainda faltam na tabela. Alimenta a mensagem ao usuário. */
export function missingPriceTiers(
  table: readonly PriceTier[],
  classDayCount: number,
): number[] {
  const missing: number[] = []
  for (let dayCount = 1; dayCount <= classDayCount; dayCount++) {
    if (priceFor(table, dayCount) === null) missing.push(dayCount)
  }
  return missing
}

/**
 * Valida uma linha da tabela.
 *
 * ⚠️ Nenhuma proporcionalidade é imposta (RN-70). O preço de 2 dias pode ser
 * menor que o dobro do de 1 dia — e costuma ser. Validar proporcionalidade
 * impediria a política de preços que a escola de fato pratica.
 */
export function isValidPriceTier(tier: PriceTier, classDayCount: number): boolean {
  if (!Number.isInteger(tier.dayCount)) return false
  if (tier.dayCount < 1 || tier.dayCount > classDayCount) return false
  if (!Number.isInteger(tier.amount) || tier.amount < 0) return false
  return true
}

/**
 * Indica se a turma aparece na lista de aula de algum professor (RN-66).
 *
 * Turma sem professor não aparece para ninguém — consequência da decisão
 * Q8=A. Precisa estar visível na interface, senão o dono lê como defeito.
 */
export function isVisibleToAnyTeacher(teacherId: string | null): boolean {
  return teacherId !== null
}
