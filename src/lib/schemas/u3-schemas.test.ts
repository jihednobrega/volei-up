import { describe, expect, it } from 'vitest'
import fc from 'fast-check'

import { paymentSchema, reversePaymentSchema } from './payment'
import { expenseCategorySchema, expenseSchema } from './expense'
import { parseCents } from '../domain/money'
import { cents, validMoneyInput } from '../domain/generators'

/**
 * =============================================================================
 * SCHEMAS DA U3
 * =============================================================================
 *
 * A fronteira entre a entrada do usuário e o domínio.
 *
 * ⚠️ Registrado aqui porque é onde um defeito real apareceu: **o schema recebe
 * centavos, nunca o texto digitado**. Quem chamar `safeParse` com "180,00"
 * recebe NaN, porque `z.coerce.number()` não entende vírgula decimal.
 *
 * A conversão é responsabilidade da ação, via `parseCents`. Há teste abaixo
 * fixando os dois lados desse contrato.
 * =============================================================================
 */

const march = new Date('2026-03-01T12:00:00.000Z')

/** Base sem mês de referência — a taxa de matrícula usa esta forma. */
const paymentBase = {
  enrollmentId: 'enr-1',
  type: 'MONTHLY_FEE' as const,
  amount: 15000,
  paidAt: new Date('2026-03-05T12:00:00.000Z'),
  method: 'PIX' as const,
}

const validPayment = { ...paymentBase, referenceMonth: march }

describe('paymentSchema', () => {
  it('aceita uma mensalidade completa', () => {
    expect(paymentSchema.safeParse(validPayment).success).toBe(true)
  })

  it('exige mês de referência na mensalidade', () => {
    const result = paymentSchema.safeParse(paymentBase)

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('mês')
    }
  })

  it('aceita taxa de matrícula sem mês de referência', () => {
    expect(
      paymentSchema.safeParse({ ...paymentBase, type: 'ENROLLMENT_FEE' }).success,
    ).toBe(true)
  })

  /**
   * ⚠️ A verificação que impede a taxa de quitar uma mensalidade.
   *
   * Se o schema aceitasse silenciosamente um mês numa taxa, ela entraria na
   * soma daquele mês e o quitaria — sem ninguém ter pago mensalidade alguma.
   * A recusa expõe o engano de quem chamou, em vez de escondê-lo até o
   * relatório.
   */
  it('recusa mês de referência na taxa de matrícula, em vez de descartá-lo', () => {
    const result = paymentSchema.safeParse({ ...validPayment, type: 'ENROLLMENT_FEE' })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('não se refere a um mês')
    }
  })

  it('aceita valor zero como isenção registrada', () => {
    // RN-106: zero é diferente de mês sem pagamento algum.
    expect(paymentSchema.safeParse({ ...validPayment, amount: 0 }).success).toBe(true)
  })

  it('recusa valor negativo', () => {
    expect(paymentSchema.safeParse({ ...validPayment, amount: -100 }).success).toBe(false)
  })

  it('recusa forma de pagamento desconhecida', () => {
    expect(paymentSchema.safeParse({ ...validPayment, method: 'BOLETO' }).success).toBe(false)
  })

  it('traz as duas confirmações falsas por padrão', () => {
    const result = paymentSchema.safeParse(validPayment)

    // Um formulário nunca pula os avisos das RN-118 e RN-135 por omissão.
    expect(result.success && result.data.confirmSettled).toBe(false)
    expect(result.success && result.data.confirmBeforeCutoff).toBe(false)
  })
})

// =============================================================================
// O contrato de conversão monetária
// =============================================================================

describe('fronteira entre texto digitado e centavos', () => {
  /**
   * ⚠️ TESTE DE REGRESSÃO DE UM DEFEITO REAL
   *
   * Este exato descuido existia em `enrollments.ts` da U2: o texto do
   * `AmountField` era passado direto ao schema. `Number("180,00")` é NaN, e a
   * matrícula falharia sempre que o valor tivesse vírgula — ou seja, sempre.
   *
   * O teste fixa o contrato: o schema **não** entende texto brasileiro, e a
   * ação **precisa** converter antes.
   */
  it('o schema não entende o texto brasileiro do AmountField', () => {
    const result = paymentSchema.safeParse({ ...validPayment, amount: '180,00' })
    expect(result.success).toBe(false)
  })

  it('o schema aceita o resultado de parseCents', () => {
    const converted = parseCents('180,00')

    expect(converted).toBe(18000)
    expect(paymentSchema.safeParse({ ...validPayment, amount: converted }).success).toBe(true)
  })

  it('parseCents recusa entrada irreconhecível em vez de devolver zero', () => {
    // RN-39, RN-105: num sistema onde zero é isenção legítima, converter um
    // erro de digitação em zero registraria uma isenção que ninguém pediu.
    expect(parseCents('abc')).toBeNull()
    expect(parseCents('')).toBeNull()
  })

  it('propriedade: todo texto válido atravessa a fronteira sem perda', () => {
    fc.assert(
      fc.property(validMoneyInput(), ({ text, expected }) => {
        const converted = parseCents(text)
        expect(converted).toBe(expected)

        const result = paymentSchema.safeParse({ ...validPayment, amount: converted })
        expect(result.success).toBe(true)
        if (result.success) expect(result.data.amount).toBe(expected)
      }),
    )
  })
})

describe('reversePaymentSchema', () => {
  it('aceita um motivo explicativo', () => {
    expect(
      reversePaymentSchema.safeParse({ paymentId: 'p1', reason: 'lançado em duplicidade' })
        .success,
    ).toBe(true)
  })

  /**
   * O motivo é o que responde, seis meses depois, "por que este pagamento foi
   * estornado". Um caractere não responde nada — e um campo obrigatório que
   * aceita "x" é um campo opcional com etapa extra.
   */
  it('recusa motivo vazio ou simbólico', () => {
    expect(reversePaymentSchema.safeParse({ paymentId: 'p1', reason: '' }).success).toBe(false)
    expect(reversePaymentSchema.safeParse({ paymentId: 'p1', reason: 'x' }).success).toBe(false)
  })
})

// =============================================================================
// Despesas
// =============================================================================

const validExpense = {
  categoryId: 'cat-1',
  description: 'Aluguel da quadra de março',
  amount: 120000,
  spentAt: new Date('2026-03-05T12:00:00.000Z'),
}

describe('expenseSchema', () => {
  it('aceita uma despesa completa', () => {
    expect(expenseSchema.safeParse(validExpense).success).toBe(true)
  })

  it('exige categoria', () => {
    expect(expenseSchema.safeParse({ ...validExpense, categoryId: '' }).success).toBe(false)
  })

  it('exige descrição com conteúdo', () => {
    // RN-122: "a" não descreve despesa nenhuma, e o relatório do mês seguinte
    // seria uma lista de letras soltas.
    expect(expenseSchema.safeParse({ ...validExpense, description: 'a' }).success).toBe(false)
  })

  it('recusa valor negativo', () => {
    expect(expenseSchema.safeParse({ ...validExpense, amount: -1 }).success).toBe(false)
  })

  it('propriedade: qualquer valor não negativo em centavos é aceito', () => {
    fc.assert(
      fc.property(cents(), (amount) => {
        expect(expenseSchema.safeParse({ ...validExpense, amount }).success).toBe(true)
      }),
    )
  })
})

describe('expenseCategorySchema', () => {
  it('aceita um nome de categoria', () => {
    expect(expenseCategorySchema.safeParse({ name: 'Arbitragem' }).success).toBe(true)
  })

  it('remove espaços das pontas', () => {
    const result = expenseCategorySchema.safeParse({ name: '  Arbitragem  ' })
    expect(result.success && result.data.name).toBe('Arbitragem')
  })

  it('recusa nome curto demais', () => {
    expect(expenseCategorySchema.safeParse({ name: 'a' }).success).toBe(false)
  })
})
