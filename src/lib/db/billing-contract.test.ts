import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * =============================================================================
 * CONTRATO DAS CONSULTAS DA U4
 * =============================================================================
 *
 * Verificam **o que é enviado ao banco**, não o que volta dele — mesmo padrão
 * do contrato do professor e do financeiro.
 *
 * Três coisas travadas aqui:
 *
 *   1. Escopo de filial em todas as consultas (INV-08)
 *   2. **Telefone sai do banco em um único lugar** — a lista de vencimentos
 *   3. O módulo do professor continua sem consulta desta unidade (INV-06)
 * =============================================================================
 */

const enrollmentFindMany = vi.fn().mockResolvedValue([])
const paymentFindMany = vi.fn().mockResolvedValue([])
const expenseFindMany = vi.fn().mockResolvedValue([])
const classFindMany = vi.fn().mockResolvedValue([])
const templateFindFirst = vi.fn().mockResolvedValue(null)
const templateUpsert = vi.fn().mockResolvedValue({})

vi.mock('./client', () => ({
  prisma: {
    enrollment: { findMany: enrollmentFindMany },
    payment: { findMany: paymentFindMany },
    expense: { findMany: expenseFindMany },
    class: { findMany: classFindMany },
    billingMessageTemplate: { findFirst: templateFindFirst, upsert: templateUpsert },
  },
}))

const duesModule = await import('./dues')
const reportsModule = await import('./reports')
const billingModule = await import('./billing')

const scope = {
  active: 'branch-1',
  allowed: ['branch-1', 'branch-2'],
} as unknown as Parameters<typeof duesModule.findActiveEnrollmentsForDues>[0]

const from = new Date(Date.UTC(2026, 2, 1, 12))
const to = new Date(Date.UTC(2026, 2, 31, 12))

function argsOf(mock: { mock: { calls: unknown[][] } }): Record<string, unknown> {
  return (mock.mock.calls[0]?.[0] ?? {}) as Record<string, unknown>
}

function whereOf(mock: { mock: { calls: unknown[][] } }): Record<string, unknown> {
  return (argsOf(mock)['where'] ?? {}) as Record<string, unknown>
}

/** Achata um objeto `select` do Prisma, incluindo relações aninhadas. */
function selectedFields(select: unknown, prefix = ''): string[] {
  if (select === null || typeof select !== 'object') return []

  const fields: string[] = []

  for (const [key, value] of Object.entries(select as Record<string, unknown>)) {
    if (value === true) {
      fields.push(`${prefix}${key}`)
      continue
    }

    if (value !== null && typeof value === 'object' && 'select' in value) {
      fields.push(
        ...selectedFields((value as { select: unknown }).select, `${prefix}${key}.`),
      )
    }
  }

  return fields
}

beforeEach(() => {
  for (const mock of [
    enrollmentFindMany,
    paymentFindMany,
    expenseFindMany,
    classFindMany,
    templateFindFirst,
    templateUpsert,
  ]) {
    mock.mockClear()
  }
})

// =============================================================================
// 1. Escopo de filial
// =============================================================================

describe('escopo de filial', () => {
  it('filtra vencimentos por filial', async () => {
    await duesModule.findActiveEnrollmentsForDues(scope)
    expect(whereOf(enrollmentFindMany)['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
  })

  it('filtra pagamentos do relatório por filial', async () => {
    await reportsModule.findPaymentsForReport(scope, from, to)
    expect(whereOf(paymentFindMany)['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
  })

  it('filtra despesas do relatório por filial', async () => {
    await reportsModule.findExpensesForReport(scope, from, to)
    expect(whereOf(expenseFindMany)['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
  })

  it('filtra turmas do relatório por filial', async () => {
    await reportsModule.findClassesForReport(scope)
    expect(whereOf(classFindMany)['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
  })

  it('filtra inadimplência por filial', async () => {
    await reportsModule.findEnrollmentsForDelinquency(scope)
    expect(whereOf(enrollmentFindMany)['branchId']).toEqual({ in: ['branch-1', 'branch-2'] })
  })

  /**
   * O texto de cobrança usa a filial **ativa**, não a lista de permitidas.
   *
   * Ele é editado numa filial por vez; usar a lista permitiria ler o texto de
   * outra unidade por acidente de ordenação.
   */
  it('texto de cobrança usa a filial ativa', async () => {
    await billingModule.findTemplate(scope)
    expect(whereOf(templateFindFirst)['branchId']).toBe('branch-1')
  })
})

// =============================================================================
// 2. ⚠️ O telefone sai do banco em um lugar só
// =============================================================================

describe('projeção de contato', () => {
  /**
   * Telefone é dado pessoal. A lista de vencimentos precisa dele para montar o
   * link de cobrança — e é a **única** consulta do sistema que o carrega.
   */
  it('a lista de vencimentos traz telefone, porque monta a cobrança', async () => {
    await duesModule.findActiveEnrollmentsForDues(scope)

    const fields = selectedFields(argsOf(enrollmentFindMany)['select'])
    expect(fields).toContain('student.phone')
    expect(fields).toContain('student.guardianPhone')
  })

  it('a consulta de inadimplência NÃO traz telefone', async () => {
    await reportsModule.findEnrollmentsForDelinquency(scope)

    const fields = selectedFields(argsOf(enrollmentFindMany)['select'])
    expect(fields.filter((field) => /phone|cpf/i.test(field))).toEqual([])
  })

  it('a consulta de pagamentos do relatório NÃO traz telefone nem CPF', async () => {
    await reportsModule.findPaymentsForReport(scope, from, to)

    const fields = selectedFields(argsOf(paymentFindMany)['select'])
    expect(fields.filter((field) => /phone|cpf|guardian/i.test(field))).toEqual([])
  })
})

// =============================================================================
// 3. A atribuição não é feita no banco
// =============================================================================

describe('recorte de período', () => {
  /**
   * ⚠️ A consulta de relatório **não filtra por mês de referência**.
   *
   * A regra de atribuição não é expressável em cláusula `where`: um pagamento
   * referente a abril pode ter sido pago em maio, e um referente a janeiro
   * conta em março por causa da data de corte.
   *
   * Filtrar aqui traria o conjunto errado, e o erro apareceria como receita
   * faltando no relatório — sem nada indicando a causa.
   */
  it('a consulta de pagamentos não filtra por mês de referência', async () => {
    await reportsModule.findPaymentsForReport(scope, from, to)

    const where = whereOf(paymentFindMany)
    expect(where['referenceMonth']).toBeUndefined()
    expect(where['paidAt']).toBeDefined()
  })

  it('a faixa de datas é alargada para além do período pedido', async () => {
    await reportsModule.findPaymentsForReport(scope, from, to)

    const paidAt = whereOf(paymentFindMany)['paidAt'] as { gte: Date; lte: Date }

    // Sem alargar, o pagamento feito fora do mês que ele cobre ficaria de fora.
    expect(paidAt.gte.getTime()).toBeLessThan(from.getTime())
    expect(paidAt.lte.getTime()).toBeGreaterThan(to.getTime())
  })

  /**
   * A despesa **é** filtrada no banco, e a assimetria é correta: ela é
   * atribuída pela data em que o dinheiro saiu, sem regra de competência.
   */
  it('a consulta de despesas filtra pelo período, sem alargar', async () => {
    await reportsModule.findExpensesForReport(scope, from, to)

    const spentAt = whereOf(expenseFindMany)['spentAt'] as { gte: Date; lte: Date }
    expect(spentAt.gte).toBe(from)
    expect(spentAt.lte).toBe(to)
  })
})

// =============================================================================
// 4. Ausências deliberadas
// =============================================================================

describe('ausências deliberadas', () => {
  it('a inadimplência inclui matrículas encerradas', async () => {
    // Uma matrícula encerrada em março pode ter deixado fevereiro em aberto, e
    // essa dívida não some porque o aluno saiu.
    await reportsModule.findEnrollmentsForDelinquency(scope)

    expect(whereOf(enrollmentFindMany)['active']).toBeUndefined()
  })

  it('a lista de vencimentos exclui turma e aluno inativos', async () => {
    await duesModule.findActiveEnrollmentsForDues(scope)

    const where = whereOf(enrollmentFindMany)
    expect(where['active']).toBe(true)
    expect(where['class']).toEqual({ active: true })
    expect(where['student']).toEqual({ active: true })
  })

  /**
   * ⚠️ INV-06 — o professor não alcança nada desta unidade.
   *
   * Se alguém acrescentar consulta de cobrança ou relatório ao módulo
   * restrito, este teste falha.
   */
  it('o módulo do professor continua sem consulta desta unidade', async () => {
    const teacherModule = await import('./teacher/index')

    for (const name of Object.keys(teacherModule)) {
      expect(name).not.toMatch(/billing|due|report|delinq|revenue|cobran/i)
    }
  })
})
