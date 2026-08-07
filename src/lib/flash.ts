/**
 * =============================================================================
 * MENSAGEM DE UMA VEZ SÓ — confirmação que sobrevive à navegação
 * =============================================================================
 *
 * O problema concreto: o dono lança um pagamento e é levado para a tela
 * inicial. A operação gravou, mas **nada na tela diz isso**. Ele fica sem saber
 * se precisa lançar de novo — exatamente a insegurança que o sistema veio
 * eliminar, quando ele não confiava mais na própria planilha.
 *
 * As outras cinco operações fecham um modal e continuam na mesma tela, onde
 * estado local basta. Só o pagamento troca de rota, e por isso precisa disto.
 *
 * ⚠️ Por que `sessionStorage` e não parâmetro de URL.
 *
 * A confirmação nomeia o aluno. Boa parte é menor de idade, e o sistema já
 * trata dado de menor com cuidado declarado. Nome em query string entra no
 * histórico do navegador, em log de servidor e em qualquer captura de tela —
 * e fica lá depois que a mensagem some da tela.
 *
 * `sessionStorage` morre quando a aba fecha, não sai do dispositivo e não
 * aparece na URL.
 *
 * ⚠️ Por que "uma vez só" importa.
 *
 * `read` **apaga ao ler**. Sem isso, a confirmação reapareceria a cada visita
 * à tela inicial até o fim da sessão, e uma mensagem que persiste deixa de
 * significar "acabou de acontecer".
 * =============================================================================
 */

const KEY = 'volei-up:flash'

export interface FlashMessage {
  readonly tone: 'success' | 'info'
  readonly text: string
}

/** Guarda a mensagem para a próxima tela. Silencioso fora do navegador. */
export function writeFlash(message: FlashMessage): void {
  if (typeof window === 'undefined') return

  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(message))
  } catch {
    /*
     * `sessionStorage` lança em modo privado de alguns navegadores e quando a
     * cota estoura. Perder a confirmação é aceitável; derrubar o fluxo de
     * pagamento por causa dela não é — a gravação já aconteceu.
     */
  }
}

/** Lê e **apaga**. Devolve `null` quando não há nada. */
export function readFlash(): FlashMessage | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.sessionStorage.getItem(KEY)
    if (raw === null) return null

    window.sessionStorage.removeItem(KEY)

    const parsed: unknown = JSON.parse(raw)

    // Validação real: o conteúdo vem de storage, que outra aba ou uma versão
    // anterior do app pode ter escrito com outro formato.
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'text' in parsed &&
      typeof parsed.text === 'string' &&
      'tone' in parsed &&
      (parsed.tone === 'success' || parsed.tone === 'info')
    ) {
      return { tone: parsed.tone, text: parsed.text }
    }

    return null
  } catch {
    return null
  }
}
