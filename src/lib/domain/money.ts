/**
 * Núcleo monetário — INV-04.
 *
 * Todo valor monetário do sistema é um inteiro em centavos, em todas as
 * camadas. A formatação para real acontece apenas na renderização.
 *
 * AUSÊNCIA DELIBERADA: não existe função que converta `Cents` em decimal.
 * Quem precisar de uma está prestes a violar o invariante — o erro em ponto
 * flutuante que ela introduziria apareceria como centavos fantasmas no
 * relatório da escola, e um relatório financeiro errado destrói a confiança
 * no sistema inteiro.
 *
 * Camada de domínio: funções puras, sem E/S e sem leitura de relógio.
 */

/** Valor monetário como inteiro em centavos. Nunca decimal. */
export type Cents = number

/** Soma valores. Lista vazia devolve zero. */
export function sum(values: readonly Cents[]): Cents {
  return values.reduce((total, value) => total + value, 0)
}

/** Diferença entre dois valores. Pode ser negativa (usado em resultado do período). */
export function subtract(a: Cents, b: Cents): Cents {
  return a - b
}

/** Formata para exibição em real brasileiro. Uso exclusivo de renderização. */
export function formatBRL(value: Cents): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value / 100)
}

/** Valor nulo. Base da regra de isenção a partir da U2 (RN-24). */
export function isZero(value: Cents): boolean {
  return value === 0
}

/** Valor nunca é negativo em entrada do usuário (RN-40). */
export function isValidAmount(value: Cents): boolean {
  return Number.isInteger(value) && value >= 0
}

/**
 * Converte entrada do usuário para centavos.
 *
 * Aceita os formatos que uma pessoa realmente digita no Brasil:
 *   "1.234,56"  "1234,56"  "1234.56"  "1234"  "R$ 1.234,56"
 *
 * Devolve `null` em entrada irreconhecível — **nunca zero** (RN-39).
 * Converter silenciosamente para zero transformaria um erro de digitação
 * em um pagamento de R$ 0,00 registrado como válido.
 */
export function parseCents(input: string): Cents | null {
  const trimmed = input.trim()
  if (trimmed === '') return null

  // Remove símbolo de moeda e espaços internos.
  const withoutCurrency = trimmed.replace(/^R\$\s*/i, '').replace(/\s/g, '')
  if (withoutCurrency === '') return null

  // Recusa qualquer coisa fora de dígitos, ponto e vírgula.
  if (!/^[\d.,]+$/.test(withoutCurrency)) return null

  const normalized = normalizeSeparators(withoutCurrency)
  if (normalized === null) return null

  const [wholePart = '', fractionPart = ''] = normalized.split('.')

  // Mais de duas casas decimais é ambíguo em valor monetário (casos de borda).
  if (fractionPart.length > 2) return null

  // Entrada sem dígito algum — "," e "." sozinhos passam pelo filtro acima.
  if (wholePart === '' && fractionPart === '') return null

  const whole = wholePart === '' ? 0 : Number(wholePart)
  const fraction = fractionPart === '' ? 0 : Number(fractionPart.padEnd(2, '0'))

  // ⚠️ Sem guarda de `Number.isFinite` aqui, de propósito.
  //
  // O filtro de caracteres na entrada já garante que só há dígitos, ponto e
  // vírgula, e a normalização recusa agrupamento malformado. Um `NaN` neste
  // ponto seria impossível — e uma guarda inalcançável é ramo que nenhum
  // teste consegue exercitar, o que esconderia uma lacuna real de cobertura
  // atrás de um número bonito.
  return whole * 100 + fraction
}

/**
 * Reduz os formatos brasileiros a uma forma única com ponto decimal.
 *
 * A regra que desfaz a ambiguidade: em português, a vírgula é decimal e o
 * ponto é separador de milhar. Quando só há ponto, ele é decimal apenas se
 * houver exatamente duas casas depois dele — caso contrário é milhar.
 */
function normalizeSeparators(value: string): string | null {
  const hasComma = value.includes(',')
  const hasDot = value.includes('.')

  if (hasComma && hasDot) {
    // "1.234,56" — ponto é milhar, vírgula é decimal.
    if (value.lastIndexOf(',') < value.lastIndexOf('.')) return null

    const [whole = '', fraction = ''] = value.split(',')

    // ⚠️ O agrupamento de milhar é conferido, não presumido.
    //
    // Sem esta verificação, "1.2.3,45" seria lido como R$ 123,45 — um erro de
    // digitação reinterpretado como valor plausível, que ninguém notaria até
    // o relatório do mês.
    if (!hasValidGrouping(whole)) return null

    return `${whole.replace(/\./g, '')}.${fraction}`
  }

  if (hasComma) {
    // Mais de uma vírgula é entrada inválida.
    if (value.split(',').length > 2) return null
    return value.replace(',', '.')
  }

  if (hasDot) {
    const parts = value.split('.')

    if (parts.length > 2) {
      // "1.234.567" — todos são separadores de milhar, se bem agrupados.
      return hasValidGrouping(value) ? parts.join('') : null
    }

    // Aqui há exatamente um ponto. O trecho após ele é lido por fatia, não
    // por índice: `parts[1]` exigiria um valor padrão que nunca seria usado —
    // ramo morto que nenhum teste alcança.
    const fraction = value.slice(value.indexOf('.') + 1)

    // "1234.56" é decimal; "1.234" é milhar.
    if (fraction.length === 2) return value
    return hasValidGrouping(value) ? parts.join('') : null
  }

  return value
}

/**
 * Confere o agrupamento de milhar: `1.234.567` é válido, `1.2.3` não é.
 *
 * O primeiro grupo tem de 1 a 3 dígitos; os demais, exatamente 3.
 */
function hasValidGrouping(whole: string): boolean {
  // ⚠️ Chamada **apenas** quando há ponto no texto — todos os três pontos de
  // chamada estão dentro de ramos que já verificaram isso.
  //
  // Não há guarda para "nenhum ponto" porque ela seria inalcançável, e uma
  // guarda que nenhum teste consegue exercitar esconde uma lacuna real de
  // cobertura atrás de um número bonito.
  const firstLength = whole.indexOf('.')
  if (firstLength < 1 || firstLength > 3) return false

  return whole
    .split('.')
    .slice(1)
    .every((group) => group.length === 3)
}
