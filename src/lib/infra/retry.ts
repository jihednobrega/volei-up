/**
 * Repetição de operações — LC-06, PR-01.
 *
 * =============================================================================
 * ⚠️ ESTE MÓDULO É INTENCIONALMENTE INCAPAZ DE ENVOLVER UMA ESCRITA
 * =============================================================================
 *
 * Existe exatamente uma função exportada, `retryRead`, e não há — nem deve
 * haver — uma versão genérica `retry` nem uma `retryWrite`.
 *
 * O motivo é concreto: um lançamento de pagamento repetido automaticamente
 * produz **duplicidade financeira**. É precisamente a classe de erro que
 * destrói a confiança do cliente no controle financeiro — e a confiança no
 * controle financeiro é o produto que este projeto entrega.
 *
 * Tornar este módulo genérico convidaria alguém, algum dia, a aplicá-lo a uma
 * escrita. A limitação é a proteção, não uma lacuna a ser preenchida.
 *
 * Em falha de escrita, o erro sobe para o tratador global e o usuário decide
 * conscientemente se tenta de novo.
 * =============================================================================
 */

import { log } from './log'

const MAX_ATTEMPTS = 3
const BASE_DELAY_MS = 100

/** Erros que valem repetir: falhas transitórias de rede ou conexão. */
const TRANSIENT_ERROR_PATTERNS = [
  'ECONNRESET',
  'ETIMEDOUT',
  'ECONNREFUSED',
  'EPIPE',
  'Connection terminated',
  'Connection pool timeout',
  'Timed out fetching a new connection',
] as const

function isTransient(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const text = `${error.name} ${error.message}`
  return TRANSIENT_ERROR_PATTERNS.some((pattern) => text.includes(pattern))
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Repete uma operação de **leitura** em falha transitória.
 *
 * Até 2 repetições, com espera crescente. Erro não transitório sobe de
 * imediato, sem repetição — repetir um erro de permissão ou de validação só
 * atrasa a resposta.
 *
 * @param operation Leitura a executar. Não deve produzir efeito colateral.
 * @param label Identificação para registro, sem dado pessoal.
 */
export async function retryRead<T>(
  operation: () => Promise<T>,
  label: string,
): Promise<T> {
  let lastError: unknown

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error

      if (!isTransient(error) || attempt === MAX_ATTEMPTS) {
        throw error
      }

      log.warn(`Falha transitória em leitura: ${label}`, {
        attemptCount: attempt,
        errorName: error instanceof Error ? error.name : 'UnknownError',
      })

      await wait(BASE_DELAY_MS * 2 ** (attempt - 1))
    }
  }

  throw lastError
}
