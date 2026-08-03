/**
 * Tentativas de acesso — LC-01, PS-03, SECURITY-11.
 *
 * Alimenta os dois controles de rate limiting:
 *   • por conta  — atraso progressivo por e-mail (RN-12)
 *   • por origem — limite de requisições por endereço (PS-03)
 *
 * A decisão sobre o que fazer com as contagens vive na camada de domínio
 * (`domain/throttle.ts`). Aqui só existe a contagem.
 */

import { prisma } from './client'
import { throttleWindowStart } from '../domain/throttle'

/** Registra uma tentativa, com sucesso ou sem (RN-11). */
export async function recordAttempt(
  email: string,
  ipAddress: string,
  success: boolean,
): Promise<void> {
  await prisma.loginAttempt.create({
    data: { email, ipAddress, success },
  })
}

/**
 * Falhas recentes para um e-mail, dentro da janela de avaliação.
 *
 * Uma entrada bem-sucedida zera a contagem (RN-13): só contam as falhas
 * posteriores ao último sucesso.
 */
export async function countRecentFailuresForEmail(
  email: string,
  reference: Date,
): Promise<number> {
  const windowStart = throttleWindowStart(reference)

  const lastSuccess = await prisma.loginAttempt.findFirst({
    where: { email, success: true, createdAt: { gte: windowStart } },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true },
  })

  return prisma.loginAttempt.count({
    where: {
      email,
      success: false,
      createdAt: { gte: lastSuccess?.createdAt ?? windowStart },
    },
  })
}

/**
 * Tentativas recentes vindas de uma origem, dentro da janela.
 *
 * Conta **todas** as tentativas, não apenas as falhas. O ataque que este
 * controle detém é a varredura de muitos e-mails com uma tentativa cada —
 * contar só falhas deixaria a brecha aberta caso alguma acertasse.
 */
export function countRecentAttemptsFromOrigin(
  ipAddress: string,
  reference: Date,
): Promise<number> {
  return prisma.loginAttempt.count({
    where: {
      ipAddress,
      createdAt: { gte: throttleWindowStart(reference) },
    },
  })
}

/**
 * Descarta tentativas anteriores à janela.
 *
 * Diferente da auditoria, estes registros são descartáveis por natureza —
 * é justamente por isso que vivem em tabela separada. Apagá-los não conflita
 * com o SECURITY-14, que protege registros relevantes à segurança: esses
 * ficam em `AuditLog`, permanentes.
 */
export async function purgeOldAttempts(reference: Date): Promise<number> {
  const result = await prisma.loginAttempt.deleteMany({
    where: { createdAt: { lt: throttleWindowStart(reference) } },
  })
  return result.count
}
