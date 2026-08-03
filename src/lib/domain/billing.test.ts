import { describe, expect, it } from 'vitest'
import fc from 'fast-check'

import {
  buildWhatsAppLink,
  isDueOn,
  normalizePhone,
  recipientOf,
  renderTemplate,
  resolveDueDate,
} from './billing'
import { enrollmentWithDueDay, monthWithFewDays, studentContacts, templateText } from './generators'

/**
 * =============================================================================
 * NÚCLEO DE COBRANÇA — U4
 * =============================================================================
 *
 * A primeira parte do sistema que fala com terceiros. Um erro aqui chega no
 * WhatsApp de uma família, com valor e nome de aluno.
 * =============================================================================
 */

const march = new Date(Date.UTC(2026, 2, 1, 12))
const march10 = new Date(Date.UTC(2026, 2, 10, 12))
const march31 = new Date(Date.UTC(2026, 2, 31, 12))

const enrollment = (dueDay: number, overrides = {}) => ({
  active: true,
  startedAt: new Date(Date.UTC(2026, 0, 1, 12)),
  endedAt: null,
  dueDay,
  ...overrides,
})

// =============================================================================
// Destinatário — a decisão de maior consequência
// =============================================================================

describe('recipientOf', () => {
  it('escolhe o responsável quando há telefone dele', () => {
    const result = recipientOf({
      name: 'Joãozinho',
      phone: '11988887777',
      guardianName: 'Maria',
      guardianPhone: '11977776666',
    })

    expect(result?.kind).toBe('GUARDIAN')
    expect(result?.phone).toBe('11977776666')
    expect(result?.name).toBe('Maria')
  })

  it('escolhe o aluno quando não há responsável', () => {
    const result = recipientOf({ name: 'Ana', phone: '11988887777' })

    expect(result?.kind).toBe('STUDENT')
    expect(result?.name).toBe('Ana')
  })

  it('devolve nulo quando não há contato algum', () => {
    // RN-152: a interface leva à ficha do aluno em vez de esconder a linha.
    expect(recipientOf({ name: 'Pedro' })).toBeNull()
  })

  it('usa rótulo genérico quando o responsável não tem nome', () => {
    const result = recipientOf({ name: 'Ana', guardianPhone: '11977776666' })
    expect(result?.name).toBe('Responsável')
  })

  it('ignora telefone incompleto', () => {
    // Mandar mensagem para número que não disca é pior que não mandar.
    expect(recipientOf({ name: 'Ana', phone: '119888' })).toBeNull()
  })

  it('trata nome de responsável em branco como ausente', () => {
    const result = recipientOf({
      name: 'Ana',
      guardianName: '   ',
      guardianPhone: '11977776666',
    })
    expect(result?.name).toBe('Responsável')
  })
})

describe('normalizePhone', () => {
  it('remove máscara', () => {
    expect(normalizePhone('(11) 98888-7777')).toBe('11988887777')
  })

  it('aceita telefone fixo de dez dígitos', () => {
    expect(normalizePhone('1133334444')).toBe('1133334444')
  })

  it('recusa nulo, vazio e incompleto', () => {
    expect(normalizePhone(null)).toBeNull()
    expect(normalizePhone(undefined)).toBeNull()
    expect(normalizePhone('')).toBeNull()
    expect(normalizePhone('9999')).toBeNull()
  })
})

// =============================================================================
// Data de vencimento
// =============================================================================

describe('resolveDueDate', () => {
  it('mantém o dia quando ele existe no mês', () => {
    expect(resolveDueDate(march, 10).getUTCDate()).toBe(10)
  })

  it('cai no último dia de fevereiro comum', () => {
    expect(resolveDueDate(new Date(Date.UTC(2026, 1, 1, 12)), 31).getUTCDate()).toBe(28)
  })

  it('cai no dia 29 em fevereiro bissexto', () => {
    expect(resolveDueDate(new Date(Date.UTC(2028, 1, 1, 12)), 31).getUTCDate()).toBe(29)
  })

  it('cai no dia 30 em mês de trinta dias', () => {
    expect(resolveDueDate(new Date(Date.UTC(2026, 3, 1, 12)), 31).getUTCDate()).toBe(30)
  })
})

// =============================================================================
// Vencimento do dia
// =============================================================================

describe('isDueOn', () => {
  it('reconhece o dia do vencimento', () => {
    expect(isDueOn(enrollment(10), 15000, march10)).toBe(true)
  })

  it('não reconhece outro dia', () => {
    expect(isDueOn(enrollment(10), 15000, march31)).toBe(false)
  })

  /**
   * ⚠️ A verificação que protege a relação com a família.
   *
   * Cobrar um aluno bolsista é constrangedor para as duas partes, e o erro
   * seria do sistema, não do dono.
   */
  it('nunca cobra matrícula isenta', () => {
    expect(isDueOn(enrollment(10), 0, march10)).toBe(false)
  })

  it('não cobra matrícula inativa', () => {
    expect(isDueOn(enrollment(10, { active: false }), 15000, march10)).toBe(false)
  })

  it('não cobra matrícula que ainda não começou', () => {
    const future = enrollment(10, { startedAt: new Date(Date.UTC(2026, 5, 1, 12)) })
    expect(isDueOn(future, 15000, march10)).toBe(false)
  })

  it('não cobra matrícula encerrada antes da data', () => {
    const ended = enrollment(10, { endedAt: new Date(Date.UTC(2026, 0, 31, 12)) })
    expect(isDueOn(ended, 15000, march10)).toBe(false)
  })

  it('cobra no último dia do mês quando o vencimento não existe', () => {
    const feb28 = new Date(Date.UTC(2026, 1, 28, 12))
    expect(isDueOn(enrollment(31), 15000, feb28)).toBe(true)
  })
})

// =============================================================================
// Mensagem
// =============================================================================

const templateData = {
  aluno: 'Joãozinho',
  valor: 15000,
  vencimento: march10,
  turma: 'Intermediária',
  mes: 'março',
}

describe('renderTemplate', () => {
  it('substitui os marcadores conhecidos', () => {
    const result = renderTemplate('{aluno} deve {valor} em {vencimento}', templateData)

    expect(result).toContain('Joãozinho')
    expect(result).toContain('150,00')
    expect(result).toContain('10/03/2026')
  })

  /**
   * ⚠️ RN-154 — marcador desconhecido fica literal, sem quebrar.
   *
   * A alternativa seria recusar o texto, transformando um campo livre num
   * formulário com regras que o dono precisaria aprender — para evitar um erro
   * que ele corrige sozinho ao ver a pré-visualização.
   */
  it('mantém marcador desconhecido literal', () => {
    expect(renderTemplate('Olá {Aluno} e {nome}', templateData)).toBe('Olá {Aluno} e {nome}')
  })

  it('substitui o mesmo marcador todas as vezes', () => {
    expect(renderTemplate('{aluno} {aluno}', templateData)).toBe('Joãozinho Joãozinho')
  })

  it('devolve texto vazio sem falhar', () => {
    expect(renderTemplate('', templateData)).toBe('')
  })
})

describe('buildWhatsAppLink', () => {
  it('acrescenta o código do país quando ausente', () => {
    expect(buildWhatsAppLink('11988887777', 'oi')).toContain('wa.me/5511988887777')
  })

  it('não duplica o código do país', () => {
    expect(buildWhatsAppLink('5511988887777', 'oi')).toContain('wa.me/5511988887777')
  })

  it('codifica a mensagem', () => {
    const link = buildWhatsAppLink('11988887777', 'Olá! Valor R$ 150,00')
    expect(link).toContain('Ol%C3%A1')
    expect(link).not.toContain(' ')
  })
})

// =============================================================================
// PROPRIEDADES
// =============================================================================

describe('propriedades', () => {
  /**
   * ⚠️ P-13 — A PROPRIEDADE QUE PROTEGE A DECISÃO MAIS FÁCIL DE "CORRIGIR"
   *
   * Alguém revisando `recipientOf` vai achar natural acrescentar uma
   * verificação de idade. Parece mais correto.
   *
   * O modo de falha dessa correção não é teste vermelho: é uma cobrança no
   * telefone do filho enquanto o pai continua pagando.
   */
  it('P-13: o responsável tem precedência sempre que houver telefone dele', () => {
    fc.assert(
      fc.property(studentContacts(), ({ student, expected }) => {
        const result = recipientOf(student)

        if (expected === null) {
          expect(result).toBeNull()
          return
        }

        expect(result?.kind).toBe(expected)
      }),
    )
  })

  /** P-17 — a renderização nunca falha, qualquer que seja o texto. */
  it('P-17: renderTemplate nunca lança, com qualquer texto', () => {
    fc.assert(
      fc.property(templateText(), (template) => {
        expect(() => renderTemplate(template, templateData)).not.toThrow()
      }),
    )
  })

  /** P-18 — o dia resolvido sempre existe no mês. */
  it('P-18: resolveDueDate devolve dia existente no mês', () => {
    fc.assert(
      fc.property(monthWithFewDays(), fc.integer({ min: 1, max: 31 }), ({ month, lastDay }, dueDay) => {
        const resolved = resolveDueDate(month, dueDay)

        expect(resolved.getUTCDate()).toBeLessThanOrEqual(lastDay)
        expect(resolved.getUTCDate()).toBe(Math.min(dueDay, lastDay))
        // E continua no mês pedido, sem transbordar para o seguinte.
        expect(resolved.getUTCMonth()).toBe(month.getUTCMonth())
      }),
    )
  })

  /** Isento nunca é cobrado, qualquer que seja a matrícula ou a data. */
  it('P-11a: matrícula isenta nunca vence', () => {
    fc.assert(
      fc.property(enrollmentWithDueDay(), (candidate) => {
        expect(isDueOn(candidate, 0, march10)).toBe(false)
      }),
    )
  })
})
