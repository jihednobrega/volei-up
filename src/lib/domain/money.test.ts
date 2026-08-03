import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import { formatBRL, isValidAmount, isZero, parseCents, subtract, sum } from './money'
import { cents, centsList, invalidMoneyInput, validMoneyInput } from './generators'

/**
 * PBT-10: os dois estilos coexistem por propósitos diferentes.
 * Os testes por exemplo fixam o comportamento concreto esperado; os de
 * propriedade verificam a regra geral sobre todo o espaço de entrada.
 */

describe('money — exemplos', () => {
  it('soma valores conhecidos', () => {
    expect(sum([15_000, 20_000, 5])).toBe(35_005)
  })

  it('soma de lista vazia é zero', () => {
    expect(sum([])).toBe(0)
  })

  it('formata centavos como real', () => {
    // O separador de milhar do Intl em pt-BR é ponto, e o decimal é vírgula.
    expect(formatBRL(15_000)).toMatch(/^R\$\s?150,00$/)
    expect(formatBRL(1_234_567)).toMatch(/^R\$\s?12\.345,67$/)
    expect(formatBRL(5)).toMatch(/^R\$\s?0,05$/)
  })

  it('converte os formatos que uma pessoa digita', () => {
    expect(parseCents('1.234,56')).toBe(123_456)
    expect(parseCents('1234,56')).toBe(123_456)
    expect(parseCents('1234.56')).toBe(123_456)
    expect(parseCents('R$ 150,00')).toBe(15_000)
    expect(parseCents('150')).toBe(15_000)
    expect(parseCents('0')).toBe(0)
  })

  it('desfaz a ambiguidade do ponto pela quantidade de casas', () => {
    // Duas casas depois do ponto: decimal.
    expect(parseCents('1234.56')).toBe(123_456)
    // Três casas: separador de milhar. Sem esta regra, R$ 1.234,00 viraria R$ 1,23.
    expect(parseCents('1.234')).toBe(123_400)
    expect(parseCents('1.234.567')).toBe(123_456_700)
  })

  it('recusa entrada inválida devolvendo null, nunca zero', () => {
    // RN-39: converter silenciosamente para zero transformaria um erro de
    // digitação num pagamento de R$ 0,00 registrado como válido.
    expect(parseCents('abc')).toBeNull()
    expect(parseCents('')).toBeNull()
    expect(parseCents('10,999')).toBeNull()
    expect(parseCents('1,2,3')).toBeNull()
  })

  it('distingue zero de inválido', () => {
    expect(parseCents('0,00')).toBe(0)
    expect(isZero(parseCents('0,00') as number)).toBe(true)
    expect(parseCents('nada')).toBeNull()
  })

  it('recusa valor negativo e não inteiro', () => {
    expect(isValidAmount(-1)).toBe(false)
    expect(isValidAmount(10.5)).toBe(false)
    expect(isValidAmount(0)).toBe(true)
  })

  it('subtrai permitindo resultado negativo', () => {
    // Resultado do período pode ser negativo: despesa maior que receita.
    expect(subtract(10_000, 25_000)).toBe(-15_000)
  })
})

describe('money — propriedades (PBT-03)', () => {
  it('a soma é comutativa: a ordem não altera o total', () => {
    fc.assert(
      fc.property(centsList(), (values) => {
        const reversed = [...values].reverse()
        expect(sum(values)).toBe(sum(reversed))
      }),
    )
  })

  it('a soma é associativa: o agrupamento não altera o total', () => {
    fc.assert(
      fc.property(centsList(), fc.nat(), (values, rawSplit) => {
        const split = values.length === 0 ? 0 : rawSplit % (values.length + 1)
        const left = values.slice(0, split)
        const right = values.slice(split)
        expect(sum([sum(left), sum(right)])).toBe(sum(values))
      }),
    )
  })

  it('a soma de qualquer conjunto é exata, sem desvio de centavos', () => {
    // É o invariante que sustenta o relatório financeiro. Em ponto flutuante,
    // 0.1 + 0.2 daria 0.30000000000000004; em centavos inteiros, não há desvio.
    fc.assert(
      fc.property(centsList(), (values) => {
        const manual = values.reduce((acc, v) => acc + v, 0)
        expect(sum(values)).toBe(manual)
        expect(Number.isInteger(sum(values))).toBe(true)
      }),
    )
  })

  it('formatar e reconverter preserva o valor (PBT-02, round-trip)', () => {
    fc.assert(
      fc.property(cents(), (value) => {
        expect(parseCents(formatBRL(value))).toBe(value)
      }),
    )
  })

  it('converte corretamente todo formato brasileiro válido', () => {
    fc.assert(
      fc.property(validMoneyInput(), ({ text, expected }) => {
        expect(parseCents(text)).toBe(expected)
      }),
    )
  })

  it('nunca devolve zero para entrada inválida', () => {
    fc.assert(
      fc.property(invalidMoneyInput(), (text) => {
        expect(parseCents(text)).toBeNull()
      }),
    )
  })

  it('todo valor convertido é inteiro não negativo', () => {
    fc.assert(
      fc.property(validMoneyInput(), ({ text }) => {
        const result = parseCents(text)
        expect(result).not.toBeNull()
        expect(isValidAmount(result as number)).toBe(true)
      }),
    )
  })
})

/**
 * Agrupamento de milhar — a correção do defeito encontrado na primeira
 * execução de testes do projeto.
 *
 * `parseCents("1.2.3,45")` devolvia R$ 123,45: o agrupamento era presumido,
 * não conferido. Um erro de digitação virava valor plausível, que só apareceria
 * no relatório do mês.
 */
describe('agrupamento de milhar', () => {
  it('aceita agrupamento correto com decimal', () => {
    expect(parseCents('1.234,56')).toBe(123456)
    expect(parseCents('12.345,00')).toBe(1234500)
    expect(parseCents('123.456,78')).toBe(12345678)
  })

  it('aceita agrupamento correto sem decimal', () => {
    expect(parseCents('1.234')).toBe(123400)
    expect(parseCents('1.234.567')).toBe(123456700)
  })

  it('recusa agrupamento malformado com decimal', () => {
    expect(parseCents('1.2.3,45')).toBeNull()
    expect(parseCents('1234.5,00')).toBeNull()
  })

  it('recusa agrupamento malformado sem decimal', () => {
    expect(parseCents('1.2.3')).toBeNull()
    expect(parseCents('12.34.567')).toBeNull()
  })

  it('recusa primeiro grupo longo demais', () => {
    // Quatro dígitos antes do primeiro ponto não é agrupamento brasileiro.
    expect(parseCents('1234.567')).toBeNull()
  })

  it('trata dois dígitos após o ponto como decimal, não como milhar', () => {
    expect(parseCents('1234.56')).toBe(123456)
  })
})

describe('casos de borda dos separadores', () => {
  it('recusa vírgula depois do ponto decimal', () => {
    // "1,234.56" é o formato americano — no brasileiro, a vírgula vem por
    // último. Aceitar os dois faria "1,234" ser ambíguo.
    expect(parseCents('1,234.56')).toBeNull()
  })

  it('recusa entrada sem dígito algum', () => {
    expect(parseCents(',')).toBeNull()
    expect(parseCents('.')).toBeNull()
  })

  it('aceita valor sem parte inteira', () => {
    expect(parseCents(',50')).toBe(50)
  })

  it('aceita valor sem casas decimais', () => {
    expect(parseCents('150,')).toBe(15000)
  })

  it('completa uma casa decimal para duas', () => {
    // "150,5" é cento e cinquenta reais e cinquenta centavos, não cinco.
    expect(parseCents('150,5')).toBe(15050)
  })
})
