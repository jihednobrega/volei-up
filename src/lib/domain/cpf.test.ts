import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import { formatCpf, isValidCpf, maskCpf, normalizeCpf } from './cpf'
import { cpfWithWrongCheckDigit, repeatedDigitCpf, validCpf } from './generators'

describe('cpf — exemplos', () => {
  it('aceita CPF válido, com e sem máscara', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true)
    expect(isValidCpf('52998224725')).toBe(true)
  })

  it('recusa CPF com dígito verificador errado', () => {
    expect(isValidCpf('529.982.247-26')).toBe(false)
  })

  it('recusa sequência de dígitos repetidos', () => {
    // Passam na aritmética dos dígitos verificadores, mas nunca são CPFs
    // reais. Sem esta regra, 00000000000 seria aceito.
    expect(isValidCpf('11111111111')).toBe(false)
    expect(isValidCpf('00000000000')).toBe(false)
    expect(isValidCpf('99999999999')).toBe(false)
  })

  it('recusa comprimento diferente de 11', () => {
    expect(isValidCpf('5299822472')).toBe(false)
    expect(isValidCpf('529982247251')).toBe(false)
    expect(isValidCpf('')).toBe(false)
  })

  it('normaliza removendo tudo que não é dígito', () => {
    expect(normalizeCpf('529.982.247-25')).toBe('52998224725')
    expect(normalizeCpf(' 529 982 247 25 ')).toBe('52998224725')
  })

  it('formata para exibição', () => {
    expect(formatCpf('52998224725')).toBe('529.982.247-25')
  })

  it('devolve a entrada inalterada ao formatar valor incompleto', () => {
    // Não mascara dado inválido com aparência de válido.
    expect(formatCpf('123')).toBe('123')
  })

  it('mascara preservando apenas os últimos dígitos', () => {
    expect(maskCpf('52998224725')).toBe('***.***.247-25')
  })

  it('devolve vazio ao mascarar valor inválido', () => {
    expect(maskCpf('123')).toBe('')
  })
})

describe('cpf — propriedades (PBT-03)', () => {
  it('todo CPF gerado com dígitos verificadores corretos é aceito', () => {
    // Sem um gerador que calcula os dígitos, cerca de 99% dos casos seriam
    // inválidos e o caminho de sucesso nunca seria exercitado (PBT-07).
    fc.assert(
      fc.property(validCpf(), (cpf) => {
        expect(isValidCpf(cpf)).toBe(true)
      }),
    )
  })

  it('alterar um dígito verificador sempre invalida', () => {
    fc.assert(
      fc.property(cpfWithWrongCheckDigit(), (cpf) => {
        expect(isValidCpf(cpf)).toBe(false)
      }),
    )
  })

  it('sequências de dígito repetido são sempre recusadas', () => {
    fc.assert(
      fc.property(repeatedDigitCpf(), (cpf) => {
        expect(isValidCpf(cpf)).toBe(false)
      }),
    )
  })

  it('a validação independe da máscara (PBT-02, round-trip)', () => {
    fc.assert(
      fc.property(validCpf(), (cpf) => {
        expect(isValidCpf(formatCpf(cpf))).toBe(true)
        expect(normalizeCpf(formatCpf(cpf))).toBe(cpf)
      }),
    )
  })

  it('normalizeCpf é idempotente', () => {
    fc.assert(
      fc.property(validCpf(), (cpf) => {
        const once = normalizeCpf(cpf)
        expect(normalizeCpf(once)).toBe(once)
      }),
    )
  })

  it('a máscara nunca revela os seis primeiros dígitos', () => {
    fc.assert(
      fc.property(validCpf(), (cpf) => {
        const masked = maskCpf(cpf)
        expect(masked).not.toContain(cpf.slice(0, 6))
        expect(masked.startsWith('***.***')).toBe(true)
      }),
    )
  })
})
