/**
 * Tratamento de erro — LC-03, PR-03, PR-04, SECURITY-15, RNF-17.
 *
 * Modelo híbrido (decisão Q5=C do Application Design):
 *
 *   • ERRO ESPERADO   — validação e regra de negócio. Vira valor de retorno
 *                       `{ ok: false, error }`, com mensagem específica.
 *   • FALHA INESPERADA — banco, rede, defeito. Vira exceção, capturada pelo
 *                       tratador global, que devolve mensagem genérica ao
 *                       usuário e registra o detalhe internamente.
 *
 * A distinção importa: a opção de tratar tudo como retorno transformaria uma
 * falha de banco num `{ ok: false }` silencioso, escondendo problema real.
 */

import { log } from './log'

/** Resultado de uma ação de servidor. */
export type ActionResult<T = void> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string }

export function success(): ActionResult<void>
export function success<T>(data: T): ActionResult<T>
export function success<T>(data?: T): ActionResult<T | void> {
  return { ok: true, data: data as T }
}

export function failure(message: string): ActionResult<never> {
  return { ok: false, error: message }
}

/**
 * Mensagem genérica exibida ao usuário em falha inesperada (RNF-17).
 *
 * Diz o que fazer, não o que houve — o operador tem pouca familiaridade
 * técnica e "erro 500" não o ajuda em nada.
 */
export const GENERIC_ERROR_MESSAGE =
  'Não foi possível concluir a operação. Tente novamente em alguns instantes.'

/** Erro de autorização. Sempre fecha o acesso (PR-03). */
export class AuthorizationError extends Error {
  constructor(message = 'Acesso negado.') {
    super(message)
    this.name = 'AuthorizationError'
  }
}

/** Sessão ausente ou expirada. */
export class AuthenticationError extends Error {
  constructor(message = 'Sessão expirada. Entre novamente.') {
    super(message)
    this.name = 'AuthenticationError'
  }
}

/** Violação de regra de negócio detectada no servidor. */
export class BusinessRuleError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BusinessRuleError'
  }
}

/**
 * Envolve uma ação de servidor com o tratamento padrão.
 *
 * Erros previsíveis viram retorno com a mensagem própria; qualquer outra
 * exceção é registrada internamente e devolve a mensagem genérica.
 *
 * ⚠️ Nunca registra o objeto de erro inteiro: a mensagem de uma exceção de
 * banco pode conter trecho de consulta, e consultas carregam parâmetros —
 * que podem ser dado pessoal (SECURITY-03). Só nome e código são registrados.
 */
export async function handleAction<T>(
  operation: () => Promise<ActionResult<T>>,
): Promise<ActionResult<T>> {
  try {
    return await operation()
  } catch (error) {
    if (error instanceof BusinessRuleError) {
      return failure(error.message)
    }

    if (error instanceof AuthorizationError || error instanceof AuthenticationError) {
      log.security('Acesso negado em ação de servidor', { errorName: error.name })
      return failure(error.message)
    }

    log.error('Falha inesperada em ação de servidor', {
      errorName: error instanceof Error ? error.name : 'UnknownError',
    })

    return failure(GENERIC_ERROR_MESSAGE)
  }
}
