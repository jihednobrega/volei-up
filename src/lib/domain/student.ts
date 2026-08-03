/**
 * Regras de aluno — RN-56, RN-57, RN-60, RN-61.
 *
 * Camada de domínio: funções puras. A data de referência é sempre parâmetro
 * (RN-44) — sem isso, a regra de menoridade seria impossível de testar na
 * virada exata do aniversário, que é justamente onde ela quebra.
 */

import { TZDate } from '@date-fns/tz'
import { SCHOOL_TIMEZONE } from './calendar'
import { isValidCpf } from './cpf'

export const ADULT_AGE = 18

/** Dados de responsável, exigidos para menores de idade. */
export interface GuardianData {
  readonly name?: string | undefined
  readonly phone?: string | undefined
  readonly cpf?: string | undefined
}

export type GuardianCheck =
  | { readonly ok: true }
  | { readonly ok: false; readonly missing: readonly GuardianField[] }
  | { readonly ok: false; readonly invalidCpf: true }

export type GuardianField = 'name' | 'phone' | 'cpf'

/**
 * Idade completa na data de referência, no fuso da escola.
 *
 * O cálculo desconta o aniversário ainda não ocorrido no ano corrente — sem
 * isso, alguém que faz 18 em dezembro seria tratado como adulto em janeiro.
 */
export function ageOn(birthDate: Date, reference: Date): number {
  const birth = new TZDate(birthDate, SCHOOL_TIMEZONE)
  const now = new TZDate(reference, SCHOOL_TIMEZONE)

  let age = now.getFullYear() - birth.getFullYear()

  const monthDiff = now.getMonth() - birth.getMonth()
  const dayDiff = now.getDate() - birth.getDate()

  if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
    age -= 1
  }

  return age
}

/** Menor de 18 anos na data de referência (RN-56). */
export function isMinor(birthDate: Date, reference: Date): boolean {
  return ageOn(birthDate, reference) < ADULT_AGE
}

/**
 * Indica se os dados de responsável são exigidos.
 *
 * ⚠️ Avaliada **na data do cadastro**, não recalculada depois (RN-60). Um
 * aluno que completa 18 anos não perde o responsável já cadastrado — a
 * relação financeira pode continuar, e remover automaticamente apagaria o
 * registro de quem paga sem ninguém pedir.
 */
export function requiresGuardian(birthDate: Date, reference: Date): boolean {
  return isMinor(birthDate, reference)
}

/**
 * Verifica os dados de responsável quando exigidos.
 *
 * Devolve **quais** campos faltam, em vez de um booleano — a mensagem ao
 * usuário precisa dizer o que preencher, não apenas que algo está errado
 * (NFR-50).
 */
export function checkGuardian(
  birthDate: Date,
  reference: Date,
  guardian: GuardianData,
): GuardianCheck {
  if (!requiresGuardian(birthDate, reference)) {
    return { ok: true }
  }

  const missing: GuardianField[] = []
  if (isBlank(guardian.name)) missing.push('name')
  if (isBlank(guardian.phone)) missing.push('phone')
  if (isBlank(guardian.cpf)) missing.push('cpf')

  if (missing.length > 0) {
    return { ok: false, missing }
  }

  if (!isValidCpf(guardian.cpf as string)) {
    return { ok: false, invalidCpf: true }
  }

  return { ok: true }
}

function isBlank(value: string | undefined): boolean {
  return value === undefined || value.trim() === ''
}

/** Rótulo do campo faltante, em português (RNF-49). */
export function guardianFieldLabel(field: GuardianField): string {
  switch (field) {
    case 'name':
      return 'nome do responsável'
    case 'phone':
      return 'contato do responsável'
    case 'cpf':
      return 'CPF do responsável'
  }
}

/**
 * Aluno com histórico financeiro não pode ser excluído (RN-61).
 *
 * Excluí-lo apagaria os pagamentos dele dos relatórios de meses já fechados —
 * um total conferido pelo cliente mudaria depois de conferido.
 */
export function canBeDeleted(hasFinancialHistory: boolean): boolean {
  return !hasFinancialHistory
}
