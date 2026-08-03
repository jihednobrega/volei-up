import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * =============================================================================
 * CONTRATO DAS CONSULTAS FINANCEIRAS — U3
 * =============================================================================
 *
 * Como no contrato do professor, estes testes verificam **o que é enviado ao
 * banco**, não o que volta dele. Um teste sobre o resultado só pegaria a falha
 * com banco provisionado e dados; interceptando a consulta, ela aparece no
 * portão de integração contínua.
 *
 * Três coisas são travadas aqui, e nenhuma delas é comportamento — são
 * decisões que uma revisão futura desfaria sem perceber:
 *
 *   1. Toda consulta filtra por filial (INV-08)
 *   2. `cutoff.ts` não exporta escrita (RN-134)
 *   3. `payments.ts` não exporta exclusão (RN-120)
 * =============================================================================
 */

const paymentFindMany = vi.fn().mockResolvedValue([])
const paymentFindFirst = vi.fn().mockResolvedValue(null)
const paymentUpdateMany = vi.fn().mockResolvedValue({ count: 1 })
const paymentCreate = vi.fn().mockResolvedValue({ id: 'p1' })

const expenseFindMany = vi.fn().mockResolvedValue([])
const expenseDeleteMany = vi.fn().mockResolvedValue({ count: 1 })
const expenseCount = vi.fn().mockResolvedValue(0)

const categoryFindMany = vi.fn().mockResolvedValue([])
const cutoffFindFirst = vi.fn().mockResolvedValue(null)

vi.mock('./client', () => ({
  prisma: {
    payment: {
      findMany: paymentFindMany,
      findFirst: paymentFindFirst,
      updateMany: paymentUpdateMany,
      create: paymentCreate,
    },
    expense: {
      findMany: expenseFindMany,
      deleteMany: expenseDeleteMany,
      count: expenseCount,
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'e1' }),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    expenseCategory: {
      findMany: categoryFindMany,
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    cutoffDate: { findFirst: cutoffFindFirst },
  },
}))

const paymentsModule = await import('./payments')
const expensesModule = await import('./expenses')
const categoriesModule = await import('./expense-categories')
const cutoffModule = await import('./cutoff')

/**
 * `BranchScope` não tem construtor público — só as guardas o produzem. O teste
 * fabrica uma forma compatível, que é o único lugar do projeto onde isso é
 * legítimo.
 */
const scope = {
  active: 'branch-1',
  allowed: ['branch-1', 'branch-2'],
} as unknown as Parameters<typeof paymentsModule.findPaymentsOfEnrollment>[0]

/** Extrai a cláusula `where` do argumento enviado ao Prisma. */
function whereOf(call: unknown): Record<string, unknown> {
  const args = call as { where?: Record<string, unknown> }
  return args.where ?? {}
}

beforeEach(() => {
  for (const mock of [
    paymentFindMany,
    paymentFindFirst,
    paymentUpdateMany,
    paymentCreate,
    expenseFindMany,
    expenseDeleteMany,
    expenseCount,
    categoryFindMany,
    cutoffFindFirst,
  ]) {
    mock.mockClear()
  }
})

// =============================================================================
// 1. Escopo de filial
// =============================================================================

describe('escopo de filial nas consultas financeiras', () => {
  it('filtra pagamentos de matrícula por filial', async () => {
    await paymentsModule.findPaymentsOfEnrollment(scope, 'enr-1')

    const where = whereOf(paymentFindMany.mock.calls[0]?.[0])
    expect(where['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
  })

  it('filtra o histórico do aluno por filial', async () => {
    await paymentsModule.findPaymentsOfStudent(scope, 'stu-1')

    const where = whereOf(paymentFindMany.mock.calls[0]?.[0])
    expect(where['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
  })

  it('filtra despesas do período por filial', async () => {
    await expensesModule.findExpensesInPeriod(scope, new Date(), new Date())

    const where = whereOf(expenseFindMany.mock.calls[0]?.[0])
    expect(where['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
  })

  it('filtra categorias por filial', async () => {
    await categoriesModule.findCategories(scope)

    const where = whereOf(categoryFindMany.mock.calls[0]?.[0])
    expect(where['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
  })

  /**
   * A busca por identificador usa `findFirst` com filtro de filial, nunca
   * `findUnique`.
   *
   * `findUnique` ignoraria o escopo por construção: ele resolve pela chave
   * primária, e um identificador de outra filial devolveria o registro alheio.
   */
  it('busca por identificador usa findFirst com filtro, não findUnique', async () => {
    await paymentsModule.findPaymentById(scope, 'pay-1')

    expect(paymentFindFirst).toHaveBeenCalled()
    const where = whereOf(paymentFindFirst.mock.calls[0]?.[0])
    expect(where['id']).toBe('pay-1')
    expect(where['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
  })

  /**
   * O estorno usa `updateMany` com filtro de filial, não `update` por
   * identificador. Um identificador de outra filial não altera nada, em vez de
   * alterar o registro alheio.
   */
  it('estorno filtra por filial e só atinge pagamento ainda não estornado', async () => {
    await paymentsModule.reversePayment(scope, 'pay-1', 'lançado em duplicidade', new Date())

    const where = whereOf(paymentUpdateMany.mock.calls[0]?.[0])
    expect(where['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
    // Estornar duas vezes não sobrescreve o motivo do primeiro estorno.
    expect(where['reversedAt']).toBeNull()
  })

  it('exclusão de despesa filtra por filial', async () => {
    await expensesModule.deleteExpense(scope, 'exp-1')

    const where = whereOf(expenseDeleteMany.mock.calls[0]?.[0])
    expect(where['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
  })
})

// =============================================================================
// 2. Agregação por mês
// =============================================================================

describe('agrupamento por mês de referência', () => {
  it('exclui a taxa de matrícula da agregação mensal', async () => {
    await paymentsModule.findPaymentsByMonth(scope, 'enr-1')

    const where = whereOf(paymentFindMany.mock.calls[0]?.[0])
    // RN-116: a taxa não cobre mês algum. Incluí-la quitaria uma mensalidade
    // que ninguém pagou.
    expect(where['type']).toBe('MONTHLY_FEE')
    expect(where['referenceMonth']).toEqual({ not: null })
  })

  it('normaliza o mês de referência ao primeiro dia ao consultar', async () => {
    await paymentsModule.findPaymentsOfMonth(scope, 'enr-1', new Date(Date.UTC(2026, 2, 17, 12)))

    const where = whereOf(paymentFindMany.mock.calls[0]?.[0])
    const month = where['referenceMonth'] as Date

    // Sem normalizar, dois pagamentos do mesmo mês pareceriam meses
    // diferentes na agregação.
    expect(month.getUTCDate()).toBe(1)
    expect(month.getUTCMonth()).toBe(2)
  })

  it('normaliza o mês de referência ao gravar', async () => {
    await paymentsModule.createPayment(scope, {
      enrollmentId: 'enr-1',
      type: 'MONTHLY_FEE',
      amount: 15000,
      paidAt: new Date(),
      method: 'PIX',
      referenceMonth: new Date(Date.UTC(2026, 2, 17, 12)),
    })

    const data = (paymentCreate.mock.calls[0]?.[0] as { data: { referenceMonth: Date } }).data
    expect(data.referenceMonth.getUTCDate()).toBe(1)
  })

  it('grava a taxa de matrícula sem mês de referência', async () => {
    await paymentsModule.createPayment(scope, {
      enrollmentId: 'enr-1',
      type: 'ENROLLMENT_FEE',
      amount: 10000,
      paidAt: new Date(),
      method: 'PIX',
    })

    const data = (paymentCreate.mock.calls[0]?.[0] as { data: { referenceMonth: Date | null } })
      .data
    // RN-109: ausente, não vazio.
    expect(data.referenceMonth).toBeNull()
  })
})

// =============================================================================
// 3. AS AUSÊNCIAS — os testes que travam decisões
// =============================================================================

describe('ausências deliberadas', () => {
  /**
   * ⚠️ RN-134 — a data de corte não é escrita pela aplicação.
   *
   * Mesmo estilo do teste que trava `retryRead`. Se alguém acrescentar
   * `setCutoffDate` ou `updateCutoffDate`, este teste falha e a decisão volta
   * à discussão em vez de passar despercebida numa revisão.
   *
   * O que está em jogo: mover a data de corte muda, retroativamente, o que o
   * sistema afirma garantir. Um relatório já conferido pelo cliente mudaria de
   * valor sem que nenhum dado tivesse sido alterado.
   */
  it('cutoff.ts exporta apenas leitura', () => {
    expect(Object.keys(cutoffModule)).toEqual(['findCutoffDate'])
  })

  it('cutoff.ts não consulta escopo de filial', async () => {
    // A data de corte é da instalação inteira, não de uma unidade: o sistema
    // passou a ser fonte de verdade para todas as filiais ao mesmo tempo.
    await cutoffModule.findCutoffDate()

    const where = whereOf(cutoffFindFirst.mock.calls[0]?.[0])
    expect(where['branchId']).toBeUndefined()
  })

  /**
   * ⚠️ RN-120 — pagamento não se exclui, se estorna.
   *
   * Excluir faria o relatório de março mudar em abril, e ninguém conseguiria
   * explicar por quê. É o mesmo princípio da RN-61, que impede excluir aluno
   * com histórico financeiro.
   */
  it('payments.ts não exporta exclusão', () => {
    const exported = Object.keys(paymentsModule)

    expect(exported).not.toContain('deletePayment')
    expect(exported.filter((name) => /delete|remove|destroy/i.test(name))).toEqual([])
    // O caminho de correção existe, e é este.
    expect(exported).toContain('reversePayment')
  })

  /**
   * RN-131 — categoria com despesa lançada não some.
   *
   * Excluir deixaria despesas apontando para categoria inexistente, que
   * apareceriam no relatório sem classificação e sem explicação.
   */
  it('expense-categories.ts não exporta exclusão', () => {
    const exported = Object.keys(categoriesModule)

    expect(exported.filter((name) => /delete|remove/i.test(name))).toEqual([])
    expect(exported).toContain('setCategoryActive')
  })

  /**
   * ⚠️ INV-06 — o professor não alcança nada desta unidade.
   *
   * A verificação é sobre o módulo restrito: ele não pode ter ganhado consulta
   * alguma na U3. Se alguém acrescentar uma consulta financeira ali, este
   * teste falha.
   */
  it('o módulo do professor não ganhou consulta financeira', async () => {
    const teacherModule = await import('./teacher/index')
    const exported = Object.keys(teacherModule)

    for (const name of exported) {
      expect(name).not.toMatch(/payment|expense|amount|cutoff|revenue|financ/i)
    }
  })
})
