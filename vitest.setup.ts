import '@testing-library/jest-dom/vitest'
import * as fc from 'fast-check'

/**
 * PBT-08 — Redução automática e reprodutibilidade.
 *
 * `verbose` registra a semente e o contraexemplo mínimo em toda falha, para que
 * o cenário exato possa ser reproduzido. A redução (shrinking) permanece ativa,
 * nunca desabilitada.
 */
fc.configureGlobal({
  numRuns: 200,
  verbose: fc.VerbosityLevel.Verbose,
})

/**
 * INV-05 — O sistema opera no fuso da escola. Fixar o fuso nos testes evita
 * que uma suíte passe na máquina do desenvolvedor e falhe na integração
 * contínua por diferença de ambiente.
 */
process.env.TZ = 'America/Sao_Paulo'

/**
 * `<dialog>` no ambiente de teste.
 *
 * O `Modal` usa o elemento nativo justamente para herdar prisão de foco e
 * fechamento por Escape do navegador. O jsdom não implementa `showModal` nem
 * `close`, então sem este complemento **todo teste de modal quebraria por
 * falta do ambiente** — e a leitura apressada seria "o componente está
 * errado".
 *
 * ⚠️ Isto simula apenas a abertura e o fechamento. O comportamento de foco
 * continua sendo responsabilidade do navegador e é verificado no Playwright.
 */
if (typeof HTMLDialogElement !== 'undefined') {
  if (HTMLDialogElement.prototype.showModal === undefined) {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.open = true
    }
  }

  if (HTMLDialogElement.prototype.close === undefined) {
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.open = false
      this.dispatchEvent(new Event('close'))
    }
  }
}
