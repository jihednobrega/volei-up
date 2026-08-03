/**
 * =============================================================================
 * NÚCLEO DE COBRANÇA — U4
 * =============================================================================
 *
 * Camada de domínio: funções puras, sem E/S e sem leitura de relógio (D-02).
 *
 * ⚠️ Esta é a primeira parte do sistema que **fala com terceiros**. Um erro
 * aqui não produz tela confusa nem número errado: produz uma cobrança no
 * WhatsApp de quem não devia recebê-la, com valor e nome de aluno.
 * =============================================================================
 */

import type { Cents } from './money'
import { formatBRL } from './money'

/**
 * Texto inicial da cobrança — RN-146.
 *
 * ⚠️ **Precisa passar pelo cliente antes da entrega.** É editável pelo dono,
 * mas a primeira mensagem que sair do sistema sairá com ele, em nome da
 * escola.
 *
 * Fica no domínio, e não na semente, para ter **fonte única**: a semente grava
 * na instalação e a ação "restaurar padrão" devolve exatamente este texto. Se
 * fossem dois literais, um dia divergiriam.
 */
export const DEFAULT_BILLING_MESSAGE =
  'Olá! Passando para lembrar da mensalidade do {aluno}, no valor de {valor}, ' +
  'com vencimento em {vencimento}. Qualquer dúvida, estou à disposição.'

export type RecipientKind = 'GUARDIAN' | 'STUDENT'

export interface Recipient {
  readonly kind: RecipientKind
  readonly name: string
  /** Apenas dígitos. */
  readonly phone: string
}

/** Projeção mínima de aluno para resolver o destinatário. */
export interface BillableStudent {
  readonly name: string
  readonly phone?: string | null | undefined
  readonly guardianName?: string | null | undefined
  readonly guardianPhone?: string | null | undefined
}

// =============================================================================
// Destinatário — RN-148, RN-149, RN-152
// =============================================================================

/**
 * Resolve para quem vai a cobrança.
 *
 * ---------------------------------------------------------------------------
 * ⚠️ A IDADE NÃO É CONSULTADA EM LUGAR NENHUM DESTA FUNÇÃO
 * ---------------------------------------------------------------------------
 *
 * Parece contra-intuitivo, e é deliberado.
 *
 * A RN-60 mantém o responsável cadastrado depois dos 18 anos **porque a
 * relação financeira costuma continuar**. Quem paga é quem deve receber a
 * cobrança.
 *
 * Acrescentar `if (isAdult(...))` aqui mandaria a mensagem para o aluno
 * recém-adulto enquanto o pai continua pagando — e o pai descobriria pelo
 * filho.
 *
 * O modo de falha dessa "correção" não é um teste vermelho. É uma cobrança no
 * telefone errado. A propriedade P-13 existe exatamente para isso.
 *
 * Devolve `null` quando não há contato algum (RN-152) — a interface leva à
 * ficha do aluno em vez de esconder a linha.
 */
export function recipientOf(student: BillableStudent): Recipient | null {
  const guardianPhone = normalizePhone(student.guardianPhone)

  if (guardianPhone !== null) {
    return {
      kind: 'GUARDIAN',
      name: blankToNull(student.guardianName) ?? 'Responsável',
      phone: guardianPhone,
    }
  }

  const ownPhone = normalizePhone(student.phone)

  if (ownPhone !== null) {
    return { kind: 'STUDENT', name: student.name, phone: ownPhone }
  }

  return null
}

/** Reduz o telefone a dígitos. Devolve `null` se não sobrar número utilizável. */
export function normalizePhone(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null

  const digits = value.replace(/\D/g, '')

  // Telefone brasileiro tem 10 ou 11 dígitos com DDD. Menos que isso não
  // discaria, e mandar mensagem para número incompleto é pior que não mandar.
  return digits.length === 10 || digits.length === 11 ? digits : null
}

// =============================================================================
// Data de vencimento — RN-139, RN-140
// =============================================================================

/**
 * Resolve o dia de vencimento dentro de um mês.
 *
 * Dia inexistente cai no último dia do mês (RN-45, RN-140): vencimento 31 em
 * fevereiro vence em 28, ou 29 em ano bissexto.
 *
 * O mês é interpretado em UTC ao meio-dia, como o restante do sistema — à
 * meia-noite, a data recuaria um dia em fuso negativo.
 */
export function resolveDueDate(month: Date, dueDay: number): Date {
  const year = month.getUTCFullYear()
  const monthIndex = month.getUTCMonth()

  // Dia 0 do mês seguinte é o último deste mês, sem aritmética de calendário.
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
  const day = Math.min(dueDay, lastDay)

  return new Date(Date.UTC(year, monthIndex, day, 12, 0, 0, 0))
}

/** Projeção mínima de matrícula para o cálculo de vencimento. */
export interface DueCandidate {
  readonly active: boolean
  readonly startedAt: Date
  readonly endedAt?: Date | null | undefined
  readonly dueDay: number
}

/**
 * Indica se a matrícula vence na data de referência.
 *
 * ⚠️ A ORDEM DAS CONDIÇÕES É REGRA, NÃO OTIMIZAÇÃO.
 *
 * O filtro de isenção vem **antes** do cálculo de data (RN-147). Assim nenhum
 * caminho alcança a comparação de dia com uma matrícula isenta — cobrar um
 * aluno bolsista é constrangedor para as duas partes, e o erro seria do
 * sistema, não do dono.
 */
export function isDueOn(
  enrollment: DueCandidate,
  amountInForce: Cents,
  reference: Date,
): boolean {
  if (!enrollment.active) return false
  if (enrollment.startedAt.getTime() > reference.getTime()) return false

  const { endedAt } = enrollment
  if (endedAt !== undefined && endedAt !== null && endedAt.getTime() < reference.getTime()) {
    return false
  }

  // RN-147 — isento nunca é cobrado.
  if (amountInForce <= 0) return false

  const due = resolveDueDate(reference, enrollment.dueDay)
  return due.getUTCDate() === reference.getUTCDate()
}

// =============================================================================
// Mensagem — RN-153, RN-154
// =============================================================================

export interface TemplateData {
  readonly aluno: string
  readonly valor: Cents
  readonly vencimento: Date
  readonly turma: string
  readonly mes: string
}

const DATE_FORMATTER = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' })

/**
 * Substitui os marcadores do texto escrito pelo dono.
 *
 * ⚠️ **Nunca falha.** Marcador desconhecido — `{Aluno}`, `{nome}`, `{}` — é
 * mantido literal (RN-154).
 *
 * A alternativa seria recusar o texto, o que transformaria um campo livre num
 * formulário com regras que o dono precisaria aprender, para evitar um erro
 * que ele corrige sozinho ao ver a pré-visualização.
 */
export function renderTemplate(template: string, data: TemplateData): string {
  const values: Readonly<Record<string, string>> = {
    aluno: data.aluno,
    valor: formatBRL(data.valor),
    vencimento: DATE_FORMATTER.format(data.vencimento),
    turma: data.turma,
    mes: data.mes,
  }

  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)
}

/**
 * Monta o link que abre o WhatsApp com a mensagem pronta — RN-151.
 *
 * O código do país é acrescentado quando ausente: o `wa.me` exige o formato
 * internacional, e o dono digita o telefone como fala.
 */
export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '')
  const international = digits.startsWith('55') ? digits : `55${digits}`

  return `https://wa.me/${international}?text=${encodeURIComponent(message)}`
}

function blankToNull(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}
