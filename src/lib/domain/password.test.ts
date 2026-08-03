import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import {
  MIN_PASSWORD_LENGTH,
  checkNewPassword,
  normalizeEmail,
  passwordRejectionMessage,
} from './password'

describe('password — exemplos', () => {
  it('recusa senha curta demais', () => {
    const result = checkNewPassword('curta')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('TOO_SHORT')
  })

  it('aceita senha no comprimento mínimo', () => {
    expect(checkNewPassword('Quadra#8').ok).toBe(true)
  })

  it('recusa senha comum, mesmo com comprimento suficiente', () => {
    const result = checkNewPassword('senha123')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('TOO_COMMON')
  })

  it('recusa senha comum independentemente de maiúsculas', () => {
    const result = checkNewPassword('SENHA123')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('TOO_COMMON')
  })

  it('recusa senha igual à atual na troca', () => {
    const result = checkNewPassword('Quadra#8', 'Quadra#8')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('SAME_AS_CURRENT')
  })

  it('não aplica a regra de senha anterior na criação', () => {
    // A RN-03 só vale na troca; na criação não há senha anterior.
    expect(checkNewPassword('Quadra#8').ok).toBe(true)
  })

  it('a mensagem de recusa diz o que fazer, em português', () => {
    // NFR-49 e NFR-50: o operador tem pouca familiaridade técnica; a mensagem
    // precisa orientar, não apenas relatar.
    expect(passwordRejectionMessage('TOO_SHORT')).toContain(String(MIN_PASSWORD_LENGTH))
    expect(passwordRejectionMessage('TOO_COMMON')).toContain('Escolha outra')
    expect(passwordRejectionMessage('SAME_AS_CURRENT')).toContain('diferente da atual')
  })

  it('normaliza e-mail para minúsculas e sem espaços', () => {
    // Sem isso, "Dono@Escola.com " e "dono@escola.com" seriam contas distintas.
    expect(normalizeEmail('  Dono@Escola.COM.BR ')).toBe('dono@escola.com.br')
  })
})

describe('password — propriedades (PBT-03)', () => {
  it('nenhuma senha abaixo do mínimo é aceita', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: MIN_PASSWORD_LENGTH - 1 }), (password) => {
        const result = checkNewPassword(password)
        expect(result.ok).toBe(false)
        if (!result.ok) expect(result.reason).toBe('TOO_SHORT')
      }),
    )
  })

  it('toda recusa vem acompanhada de uma razão com mensagem própria', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 40 }), (password) => {
        const result = checkNewPassword(password)
        if (!result.ok) {
          const message = passwordRejectionMessage(result.reason)
          expect(message.length).toBeGreaterThan(0)
        }
      }),
    )
  })

  it('senha idêntica à atual é sempre recusada, qualquer que seja', () => {
    fc.assert(
      fc.property(fc.string({ minLength: MIN_PASSWORD_LENGTH, maxLength: 40 }), (password) => {
        const result = checkNewPassword(password, password)
        expect(result.ok).toBe(false)
      }),
    )
  })

  it('normalizeEmail é idempotente', () => {
    // Aplicar duas vezes produz o mesmo resultado — garante que o valor
    // guardado no banco não muda a cada gravação.
    fc.assert(
      fc.property(fc.emailAddress(), (email) => {
        const once = normalizeEmail(email)
        expect(normalizeEmail(once)).toBe(once)
      }),
    )
  })

  it('normalizeEmail nunca deixa maiúscula ou espaço nas bordas', () => {
    fc.assert(
      fc.property(fc.emailAddress(), fc.nat({ max: 3 }), (email, padding) => {
        const padded = ' '.repeat(padding) + email.toUpperCase() + ' '.repeat(padding)
        const normalized = normalizeEmail(padded)
        expect(normalized).toBe(normalized.toLowerCase())
        expect(normalized).toBe(normalized.trim())
      }),
    )
  })
})
