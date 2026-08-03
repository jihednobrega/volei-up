/**
 * Alertas de segurança — SECURITY-14, decisão Q4=A do Infrastructure Design.
 *
 * Uma rotina agendada consulta a tabela de auditoria em busca de padrões
 * suspeitos e notifica. Sem serviço externo de registros: os eventos já estão
 * no banco, permanentes, e a plataforma oferece agendamento no plano
 * contratado.
 *
 * ⚠️ DESTINATÁRIO: o **desenvolvedor**, nunca o cliente.
 *
 * O dono da escola não sabe o que fazer com "12 falhas de autenticação na
 * última hora". Alerta que o destinatário não consegue interpretar é ruído —
 * e ruído treina as pessoas a ignorarem alertas, inclusive os que importam.
 */

import { prisma } from '../db/client'
import { log } from './log'

/** Janela de avaliação da rotina. Deve coincidir com a periodicidade. */
export const ALERT_WINDOW_MINUTES = 60

/** Limiares que disparam alerta. */
const THRESHOLDS = {
  /** Falhas de autenticação para o mesmo e-mail. */
  failuresPerEmail: 10,
  /** Falhas de autenticação no total, qualquer e-mail. */
  failuresTotal: 40,
  /** Acessos negados por papel ou por filial fora do vínculo. */
  accessDenied: 3,
  /** Qualquer excedente de limite por origem já é relevante. */
  rateLimited: 1,
} as const

export interface AlertFinding {
  readonly kind: 'FAILURES_PER_EMAIL' | 'FAILURES_TOTAL' | 'ACCESS_DENIED' | 'RATE_LIMITED'
  readonly count: number
  readonly detail: string
}

/**
 * Avalia os limiares. Função pura sobre contagens — testável sem banco.
 */
export function evaluateFindings(counts: {
  readonly failuresTotal: number
  readonly maxFailuresForSingleEmail: number
  readonly accessDenied: number
  readonly rateLimited: number
}): AlertFinding[] {
  const findings: AlertFinding[] = []

  if (counts.maxFailuresForSingleEmail >= THRESHOLDS.failuresPerEmail) {
    findings.push({
      kind: 'FAILURES_PER_EMAIL',
      count: counts.maxFailuresForSingleEmail,
      detail: 'Muitas falhas de autenticação concentradas em uma única conta.',
    })
  }

  if (counts.failuresTotal >= THRESHOLDS.failuresTotal) {
    findings.push({
      kind: 'FAILURES_TOTAL',
      count: counts.failuresTotal,
      detail: 'Volume alto de falhas de autenticação, possivelmente uma varredura.',
    })
  }

  if (counts.accessDenied >= THRESHOLDS.accessDenied) {
    findings.push({
      kind: 'ACCESS_DENIED',
      count: counts.accessDenied,
      detail: 'Tentativas repetidas de acessar recurso sem permissão.',
    })
  }

  if (counts.rateLimited >= THRESHOLDS.rateLimited) {
    findings.push({
      kind: 'RATE_LIMITED',
      count: counts.rateLimited,
      detail: 'Limite por origem acionado.',
    })
  }

  return findings
}

/** Coleta as contagens da janela a partir da tabela de auditoria. */
export async function collectCounts(reference: Date) {
  const since = new Date(reference.getTime() - ALERT_WINDOW_MINUTES * 60_000)

  const [failures, accessDenied, rateLimited] = await Promise.all([
    prisma.auditLog.groupBy({
      by: ['attemptedEmail'],
      where: { action: 'SIGN_IN_FAILED', createdAt: { gte: since } },
      _count: { _all: true },
    }),
    prisma.auditLog.count({
      where: { action: 'ACCESS_DENIED', createdAt: { gte: since } },
    }),
    prisma.auditLog.count({
      where: { action: 'RATE_LIMITED', createdAt: { gte: since } },
    }),
  ])

  const failuresTotal = failures.reduce((total, row) => total + row._count._all, 0)
  const maxFailuresForSingleEmail = failures.reduce(
    (max, row) => Math.max(max, row._count._all),
    0,
  )

  return { failuresTotal, maxFailuresForSingleEmail, accessDenied, rateLimited }
}

/**
 * Envia o alerta por e-mail.
 *
 * ⚠️ O corpo da mensagem carrega apenas **contagens**, jamais o e-mail
 * tentado nem qualquer dado pessoal (SECURITY-03). Um alerta que vaza dado
 * pessoal por e-mail seria o oposto do que ele existe para proteger.
 *
 * Implementado com `fetch` direto, sem biblioteca: é uma chamada HTTP, e
 * acrescentar uma dependência para isso aumentaria a superfície da cadeia de
 * suprimentos sem benefício.
 */
export async function sendAlertEmail(findings: readonly AlertFinding[]): Promise<void> {
  const apiKey = process.env['ALERT_EMAIL_API_KEY']
  const recipient = process.env['ALERT_RECIPIENT_EMAIL']
  const sender = process.env['ALERT_SENDER_EMAIL']

  if (apiKey === undefined || recipient === undefined || sender === undefined) {
    // Falta de configuração não pode derrubar a rotina — mas precisa ficar
    // visível no registro, senão o alerta silenciosamente nunca chega.
    log.warn('Alertas não configurados; achados registrados apenas em log', {
      attemptCount: findings.length,
    })
    return
  }

  const lines = findings.map((f) => `• ${f.detail} (ocorrências: ${f.count})`).join('\n')

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: sender,
      to: [recipient],
      subject: `[Vôlei UP] Alerta de segurança — ${findings.length} achado(s)`,
      text: [
        `Janela avaliada: últimos ${ALERT_WINDOW_MINUTES} minutos.`,
        '',
        lines,
        '',
        'Consulte a tabela de auditoria para o detalhe.',
      ].join('\n'),
    }),
  })

  if (!response.ok) {
    log.error('Falha ao enviar alerta de segurança', { statusCode: response.status })
  }
}
