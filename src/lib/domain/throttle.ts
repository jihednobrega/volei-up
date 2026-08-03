/**
 * Proteção contra tentativas repetidas — RN-12, PS-03, SECURITY-11 e SECURITY-12.
 *
 * Duas dimensões complementares:
 *
 *   • POR CONTA  — atraso progressivo por e-mail. Protege a conta contra
 *                  ataque de senha dirigido.
 *   • POR ORIGEM — limite de requisições por endereço. Protege o serviço
 *                  contra varredura de muitos e-mails, uma tentativa cada.
 *
 * A segunda existe porque a primeira, sozinha, tem uma brecha: um atacante
 * que tente mil e-mails diferentes uma vez cada nunca dispara o atraso,
 * porque a contagem é por e-mail.
 *
 * Camada de domínio: funções puras. A contagem vem do repositório; aqui só
 * vive a decisão.
 */

/** Janela de avaliação de ambos os controles. */
export const THROTTLE_WINDOW_MINUTES = 15

/** Teto do atraso progressivo, em milissegundos. */
export const MAX_DELAY_MS = 30_000

/** Requisições permitidas por origem dentro da janela. */
export const MAX_ATTEMPTS_PER_ORIGIN = 30

/**
 * Atraso a aplicar antes de processar a tentativa seguinte (RN-12).
 *
 *   0 a 2 falhas .... sem atraso
 *   3 falhas ........ 2s
 *   4 falhas ........ 4s
 *   5 falhas ........ 8s
 *   6 ou mais ....... 30s (teto)
 *
 * O teto existe para que a regra continue sendo atraso, e não bloqueio
 * disfarçado — o que reintroduziria o vetor de negação de serviço que a
 * decisão Q4=A do Functional Design justamente evitou. Um usuário legítimo
 * sempre consegue entrar, bastando aguardar (RN-14).
 */
export function progressiveDelayMs(recentFailures: number): number {
  if (recentFailures < 3) return 0

  const exponent = recentFailures - 2
  const delay = 2 ** exponent * 1000

  return Math.min(delay, MAX_DELAY_MS)
}

/**
 * Indica se a origem excedeu o limite de requisições (PS-03).
 *
 * Ao exceder, a resposta é **idêntica à de credencial inválida** (RN-09).
 * Informar "limite excedido" revelaria ao atacante que o mecanismo existe e
 * onde está o teto.
 */
export function isOriginRateLimited(attemptsFromOrigin: number): boolean {
  return attemptsFromOrigin >= MAX_ATTEMPTS_PER_ORIGIN
}

/** Início da janela de avaliação, a partir da data de referência. */
export function throttleWindowStart(reference: Date): Date {
  return new Date(reference.getTime() - THROTTLE_WINDOW_MINUTES * 60_000)
}
