import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import { changePasswordSchema, signInSchema } from './auth'
import { createTeacherSchema, setUserBranchesSchema } from './user'
import { createBranchSchema } from './branch'

/**
 * Validação de entrada — SECURITY-05.
 *
 * A regra exige verificação de tipo, limite de comprimento, formato por
 * allow list e prevenção de injeção. As três primeiras são verificadas aqui;
 * a última é garantida pelo ORM com consulta parametrizada.
 */

describe('signInSchema', () => {
  it('aceita credenciais válidas e normaliza o e-mail', () => {
    const result = signInSchema.safeParse({
      email: '  Dono@Escola.COM.BR ',
      password: 'Quadra#8',
    })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.email).toBe('dono@escola.com.br')
  })

  it('recusa e-mail em formato inválido', () => {
    expect(signInSchema.safeParse({ email: 'nao-e-email', password: 'x' }).success).toBe(false)
  })

  it('recusa campos ausentes', () => {
    expect(signInSchema.safeParse({}).success).toBe(false)
  })

  it('impõe limite de comprimento ao e-mail', () => {
    // SECURITY-05 exige limite explícito. Sem ele, uma entrada de megabytes
    // chegaria ao banco e ao registro.
    const huge = `${'a'.repeat(300)}@exemplo.com`
    expect(signInSchema.safeParse({ email: huge, password: 'x' }).success).toBe(false)
  })

  it('impõe limite de comprimento à senha', () => {
    const huge = 'a'.repeat(500)
    expect(signInSchema.safeParse({ email: 'a@b.com', password: huge }).success).toBe(false)
  })
})

describe('changePasswordSchema', () => {
  it('aceita quando a confirmação confere', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'Antiga#1',
      newPassword: 'Quadra#82',
      confirmation: 'Quadra#82',
    })
    expect(result.success).toBe(true)
  })

  it('recusa quando a confirmação não confere', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'Antiga#1',
      newPassword: 'Quadra#82',
      confirmation: 'Quadra#83',
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.path).toContain('confirmation')
    }
  })

  it('recusa nova senha abaixo do mínimo', () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: 'Antiga#1',
      newPassword: 'curta',
      confirmation: 'curta',
    })
    expect(result.success).toBe(false)
  })
})

describe('createTeacherSchema', () => {
  it('aceita cadastro completo', () => {
    const result = createTeacherSchema.safeParse({
      name: 'Professor Silva',
      email: 'silva@escola.com.br',
      initialPassword: 'Quadra#82',
      branchIds: ['b1'],
    })
    expect(result.success).toBe(true)
  })

  it('exige ao menos uma filial', () => {
    // RN-50: usuário sem vínculo não conseguiria operar nada — nenhuma
    // consulta escopada funcionaria para ele.
    const result = createTeacherSchema.safeParse({
      name: 'Professor Silva',
      email: 'silva@escola.com.br',
      initialPassword: 'Quadra#82',
      branchIds: [],
    })
    expect(result.success).toBe(false)
  })

  it('recusa nome curto demais', () => {
    const result = createTeacherSchema.safeParse({
      name: 'Jo',
      email: 'jo@escola.com.br',
      initialPassword: 'Quadra#82',
      branchIds: ['b1'],
    })
    expect(result.success).toBe(false)
  })
})

describe('createBranchSchema', () => {
  it('normaliza espaços nas bordas', () => {
    const result = createBranchSchema.safeParse({ name: '  Unidade Centro  ' })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.name).toBe('Unidade Centro')
  })

  it('recusa nome vazio', () => {
    expect(createBranchSchema.safeParse({ name: '   ' }).success).toBe(false)
  })
})

describe('schemas — propriedades (PBT-03)', () => {
  it('nenhuma entrada acima do limite de comprimento é aceita', () => {
    fc.assert(
      fc.property(fc.integer({ min: 255, max: 1000 }), (length) => {
        const email = `${'a'.repeat(length)}@exemplo.com`
        expect(signInSchema.safeParse({ email, password: 'x' }).success).toBe(false)
      }),
    )
  })

  it('todo e-mail aceito é devolvido em minúsculas e sem espaços', () => {
    fc.assert(
      fc.property(fc.emailAddress(), (email) => {
        const result = signInSchema.safeParse({ email: ` ${email.toUpperCase()} `, password: 'x' })
        if (result.success) {
          expect(result.data.email).toBe(result.data.email.toLowerCase().trim())
        }
      }),
    )
  })

  it('nenhuma senha nova abaixo do mínimo passa pela validação', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 7 }), (short) => {
        const result = changePasswordSchema.safeParse({
          currentPassword: 'Antiga#1',
          newPassword: short,
          confirmation: short,
        })
        expect(result.success).toBe(false)
      }),
    )
  })

  it('conjunto vazio de filiais nunca é aceito', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 20 }), (userId) => {
        expect(setUserBranchesSchema.safeParse({ userId, branchIds: [] }).success).toBe(false)
      }),
    )
  })
})
