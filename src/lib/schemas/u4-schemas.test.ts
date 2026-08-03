import { describe, expect, it } from 'vitest'
import fc from 'fast-check'

import { billingLinkSchema, billingTemplateSchema, reportPeriodSchema } from './billing'
import { DEFAULT_BILLING_MESSAGE, renderTemplate } from '../domain/billing'
import { templateText } from '../domain/generators'

/**
 * =============================================================================
 * SCHEMAS DA U4
 * =============================================================================
 *
 * A unidade quase não coleta entrada — só o texto da cobrança e o recorte de
 * período. Por isso este arquivo é curto, e o que ele fixa são **ausências de
 * validação** tanto quanto validações.
 * =============================================================================
 */

const templateData = {
  aluno: 'Joãozinho',
  valor: 15000,
  vencimento: new Date(Date.UTC(2026, 2, 10, 12)),
  turma: 'Intermediária',
  mes: 'março',
}

describe('billingTemplateSchema', () => {
  it('aceita um texto de cobrança comum', () => {
    expect(billingTemplateSchema.safeParse({ body: DEFAULT_BILLING_MESSAGE }).success).toBe(true)
  })

  it('recusa texto vazio', () => {
    // Texto vazio produziria mensagem em branco no WhatsApp da família.
    expect(billingTemplateSchema.safeParse({ body: '' }).success).toBe(false)
    expect(billingTemplateSchema.safeParse({ body: '   ' }).success).toBe(false)
  })

  it('recusa texto curto demais', () => {
    expect(billingTemplateSchema.safeParse({ body: 'oi' }).success).toBe(false)
  })

  it('remove espaços das pontas', () => {
    const result = billingTemplateSchema.safeParse({ body: '  Olá, tudo bem por aí?  ' })
    expect(result.success && result.data.body).toBe('Olá, tudo bem por aí?')
  })

  /**
   * ⚠️ A AUSÊNCIA DE VALIDAÇÃO DE MARCADOR É A REGRA (RN-154)
   *
   * Recusar `{Aluno}` transformaria um campo livre num formulário com regras
   * que o dono precisaria aprender — para evitar um erro que ele corrige
   * sozinho na primeira vez que olhar a pré-visualização.
   */
  it('aceita texto com marcador escrito errado', () => {
    expect(
      billingTemplateSchema.safeParse({ body: 'Olá {Aluno}, sua mensalidade de {nome} venceu.' })
        .success,
    ).toBe(true)
  })

  it('aceita texto sem marcador algum', () => {
    expect(
      billingTemplateSchema.safeParse({ body: 'Passe aqui para acertar a mensalidade.' }).success,
    ).toBe(true)
  })
})

describe('reportPeriodSchema', () => {
  it('aceita um intervalo normal', () => {
    const result = reportPeriodSchema.safeParse({ from: '2026-03-01', to: '2026-03-31' })
    expect(result.success).toBe(true)
  })

  /**
   * Intervalo invertido é corrigido em silêncio.
   *
   * O dono errou a ordem, não os valores. Recusar seria pedir que ele repita a
   * digitação para descobrir o óbvio.
   */
  it('corrige intervalo invertido sem reclamar', () => {
    const result = reportPeriodSchema.safeParse({ from: '2026-03-31', to: '2026-03-01' })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.from.getUTCDate()).toBe(1)
      expect(result.data.to.getUTCDate()).toBe(31)
    }
  })

  it('aceita período de um único dia', () => {
    const result = reportPeriodSchema.safeParse({ from: '2026-03-15', to: '2026-03-15' })
    expect(result.success).toBe(true)
  })
})

describe('billingLinkSchema', () => {
  it('exige matrícula e mês', () => {
    expect(billingLinkSchema.safeParse({ enrollmentId: '', referenceMonth: '2026-03' }).success).toBe(
      false,
    )
  })

  it('aceita mês no formato do seletor', () => {
    expect(
      billingLinkSchema.safeParse({ enrollmentId: 'e1', referenceMonth: '2026-03' }).success,
    ).toBe(true)
  })
})

describe('propriedades', () => {
  /**
   * P-17 aplicada na fronteira: qualquer texto que o schema aceita, a
   * renderização consegue processar.
   *
   * É a garantia de que a validação e a renderização não discordam — se o
   * schema aceitasse algo que `renderTemplate` não suporta, o dono salvaria um
   * texto que quebraria na hora de cobrar.
   */
  it('todo texto aceito pelo schema é renderizável', () => {
    fc.assert(
      fc.property(templateText(), (body) => {
        const parsed = billingTemplateSchema.safeParse({ body })
        if (!parsed.success) return

        expect(() => renderTemplate(parsed.data.body, templateData)).not.toThrow()
      }),
    )
  })
})
