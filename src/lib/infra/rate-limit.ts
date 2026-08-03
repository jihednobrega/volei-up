/**
 * Limitador de requisições — LC-01, PS-03, SECURITY-11 e SECURITY-12.
 *
 * Aplica os dois controles complementares definidos no NFR Design, sobre a
 * tabela `LoginAttempt`. Sem serviço externo: seria custo mensal e ponto de
 * falha para proteger o único endpoint público de um sistema com vinte
 * usuários.
 *
 * A decisão sobre os limiares vive em `domain/throttle.ts`, puro e testado.
 * Aqui há apenas a orquestração entre contagem e decisão.
 */

import {
  countRecentAttemptsFromOrigin,
  countRecentFailuresForEmail,
  recordAttempt,
} from '../db/login-attempts'
import { isOriginRateLimited, progressiveDelayMs } from '../domain/throttle'
import { log } from './log'
import { recordAccessEvent } from '../db/audit'

export interface ThrottleDecision {
  /** Verdadeiro quando a origem excedeu o limite e a tentativa deve parar. */
  readonly blocked: boolean
  /** Atraso a aplicar antes de processar a tentativa, em milissegundos. */
  readonly delayMs: number
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Avalia os dois controles antes de processar uma tentativa de entrada.
 *
 * ⚠️ Deve ser chamada **antes** de verificar a senha, e o atraso aplicado
 * inclusive para e-mails inexistentes. Aplicá-lo somente a contas reais
 * transformaria o próprio mecanismo de proteção num revelador de quais
 * e-mails estão cadastrados.
 */
export async function evaluateThrottle(
  email: string,
  ipAddress: string,
  reference: Date,
): Promise<ThrottleDecision> {
  const [failures, originAttempts] = await Promise.all([
    countRecentFailuresForEmail(email, reference),
    countRecentAttemptsFromOrigin(ipAddress, reference),
  ])

  if (isOriginRateLimited(originAttempts)) {
    log.security('Limite por origem excedido', { attemptCount: originAttempts })
    await recordAccessEvent({ action: 'RATE_LIMITED', attemptedEmail: email })
    return { blocked: true, delayMs: 0 }
  }

  return { blocked: false, delayMs: progressiveDelayMs(failures) }
}

/**
 * Aplica o atraso decidido.
 *
 * Separado de `evaluateThrottle` para que o teste possa verificar a decisão
 * sem esperar de fato.
 */
export async function applyThrottleDelay(decision: ThrottleDecision): Promise<void> {
  if (decision.delayMs > 0) {
    await wait(decision.delayMs)
  }
}

/** Registra o desfecho da tentativa, alimentando as contagens seguintes. */
export async function registerAttemptOutcome(
  email: string,
  ipAddress: string,
  success: boolean,
): Promise<void> {
  await recordAttempt(email, ipAddress, success)
}
