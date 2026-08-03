/**
 * Geradores de domínio para testes de propriedade — PBT-07.
 *
 * A regra é explícita: geradores primitivos crus não satisfazem o PBT-07.
 * `parseCents` testado apenas com texto aleatório nunca encontraria o caso do
 * separador misto; um gerador de datas sem viradas de mês nunca encontraria
 * o bug do vencimento em 31 de fevereiro.
 *
 * Centralizados aqui para reuso entre as suítes (PBT-07, reusabilidade).
 *
 * Este arquivo é utilitário de teste e não entra no cálculo de cobertura.
 */

import * as fc from 'fast-check'
import type { Weekday } from '@prisma/client'
import type { Cents } from './money'
import type { ReferenceMonth } from './calendar'

/**
 * Valores monetários em faixa realista de escola de vôlei:
 * de R$ 0,00 (isento) a R$ 5.000,00.
 */
export const cents = (): fc.Arbitrary<Cents> => fc.integer({ min: 0, max: 500_000 })

/** Conjunto de valores, incluindo o caso da lista vazia. */
export const centsList = (): fc.Arbitrary<Cents[]> =>
  fc.array(cents(), { minLength: 0, maxLength: 60 })

/**
 * Entradas monetárias textuais **válidas**, cobrindo os formatos que uma
 * pessoa realmente digita no Brasil — inclusive o separador misto.
 */
export const validMoneyInput = (): fc.Arbitrary<{ text: string; expected: Cents }> =>
  fc
    .record({
      whole: fc.integer({ min: 0, max: 99_999 }),
      fraction: fc.integer({ min: 0, max: 99 }),
      style: fc.constantFrom(
        'comma' as const,
        'dot' as const,
        'thousands' as const,
        'currency' as const,
      ),
    })
    .map(({ whole, fraction, style }) => {
      const f = String(fraction).padStart(2, '0')
      const expected = whole * 100 + fraction

      switch (style) {
        case 'comma':
          return { text: `${whole},${f}`, expected }
        case 'dot':
          return { text: `${whole}.${f}`, expected }
        case 'thousands':
          return {
            text: `${whole.toLocaleString('pt-BR')},${f}`,
            expected,
          }
        case 'currency':
          return { text: `R$ ${whole},${f}`, expected }
      }
    })

/** Entradas que devem ser recusadas — nunca convertidas para zero (RN-39). */
export const invalidMoneyInput = (): fc.Arbitrary<string> =>
  fc.constantFrom(
    '',
    '   ',
    'abc',
    'R$',
    '12,345',
    '1,2,3',
    '10,999',
    '1.2.3,45',
    '--10',
    '10-',
    'R$ abc',
    '1e5',
  )

/**
 * Datas em faixa realista, cobrindo **viradas de mês, anos bissextos e meses
 * de 28 a 31 dias** — os casos onde a regra de vencimento realmente quebra.
 */
export const realisticDate = (): fc.Arbitrary<Date> =>
  fc.date({
    min: new Date('2024-01-01T00:00:00Z'),
    max: new Date('2030-12-31T23:59:59Z'),
    noInvalidDate: true,
  })

/** Meses de referência, incluindo fevereiro de anos bissextos. */
export const referenceMonth = (): fc.Arbitrary<ReferenceMonth> =>
  fc.record({
    year: fc.integer({ min: 2024, max: 2030 }),
    month: fc.integer({ min: 1, max: 12 }),
  })

/** Dia de vencimento informado pelo usuário, incluindo 29, 30 e 31. */
export const dayOfMonth = (): fc.Arbitrary<number> => fc.integer({ min: 1, max: 31 })

/** Dias da semana. */
export const weekday = (): fc.Arbitrary<Weekday> =>
  fc.constantFrom<Weekday>(
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
    'SUNDAY',
  )

/** Identificadores de filial, no formato usado pelo banco. */
export const branchId = (): fc.Arbitrary<string> =>
  fc.hexaString({ minLength: 20, maxLength: 25 }).map((s) => `c${s}`)

/** Conjunto não vazio de filiais, sem repetição (RN-50). */
export const branchIds = (): fc.Arbitrary<string[]> =>
  fc.uniqueArray(branchId(), { minLength: 1, maxLength: 6 })

/** Contagem de falhas recentes, cobrindo a faixa toda do atraso progressivo. */
export const failureCount = (): fc.Arbitrary<number> => fc.integer({ min: 0, max: 50 })

// =============================================================================
// U2 — Cadastros e aula do dia
// =============================================================================

/** Calcula um dígito verificador de CPF. Espelha a regra oficial. */
function cpfCheckDigit(digits: readonly number[], startWeight: number): number {
  let total = 0
  for (let index = 0; index < digits.length; index++) {
    total += (digits[index] as number) * (startWeight - index)
  }
  const remainder = total % 11
  return remainder < 2 ? 0 : 11 - remainder
}

/**
 * CPFs **válidos**, com dígitos verificadores calculados.
 *
 * Gerar strings de 11 dígitos aleatórios produziria CPF válido em cerca de 1%
 * dos casos — o teste passaria sem nunca exercitar o caminho de sucesso.
 */
export const validCpf = (): fc.Arbitrary<string> =>
  fc
    .array(fc.integer({ min: 0, max: 9 }), { minLength: 9, maxLength: 9 })
    // Evita as sequências repetidas, que são recusadas por regra própria.
    .filter((base) => new Set(base).size > 1)
    .map((base) => {
      const first = cpfCheckDigit(base, 10)
      const second = cpfCheckDigit([...base, first], 11)
      return [...base, first, second].join('')
    })

/** CPFs **inválidos** por dígito verificador incorreto. */
export const cpfWithWrongCheckDigit = (): fc.Arbitrary<string> =>
  fc
    .tuple(validCpf(), fc.integer({ min: 9, max: 10 }), fc.integer({ min: 1, max: 9 }))
    .map(([cpf, position, shift]) => {
      const digits = [...cpf]
      const original = Number(digits[position])
      digits[position] = String((original + shift) % 10)
      return digits.join('')
    })
    .filter((cpf) => {
      // Garante que a alteração de fato produziu um CPF diferente.
      const digits = [...cpf].map(Number)
      const base = digits.slice(0, 9)
      return (
        cpfCheckDigit(base, 10) !== digits[9] ||
        cpfCheckDigit(digits.slice(0, 10), 11) !== digits[10]
      )
    })

/** Sequências de dígito repetido, que passam na aritmética mas não são CPFs. */
export const repeatedDigitCpf = (): fc.Arbitrary<string> =>
  fc.integer({ min: 0, max: 9 }).map((digit) => String(digit).repeat(11))

/**
 * Par de datas cobrindo a **virada exata dos 18 anos**.
 *
 * ⚠️ É o gerador mais importante desta unidade. Datas de nascimento aleatórias
 * quase nunca cairiam exatamente no aniversário de 18 anos — que é justamente
 * onde a regra de menoridade quebra.
 *
 * `offsetDays` desloca a data de referência: −1 é véspera do aniversário,
 * 0 é o próprio dia, +1 é o dia seguinte.
 */
export const eighteenthBirthdayBoundary = (): fc.Arbitrary<{
  birthDate: Date
  reference: Date
  offsetDays: number
}> =>
  fc
    .record({
      year: fc.integer({ min: 2006, max: 2012 }),
      month: fc.integer({ min: 0, max: 11 }),
      day: fc.integer({ min: 1, max: 28 }),
      offsetDays: fc.constantFrom(-1, 0, 1),
    })
    .map(({ year, month, day, offsetDays }) => {
      const birthDate = new Date(Date.UTC(year, month, day, 12))
      const reference = new Date(Date.UTC(year + 18, month, day + offsetDays, 12))
      return { birthDate, reference, offsetDays }
    })

/** Datas de nascimento realistas, de criança a adulto. */
export const birthDate = (): fc.Arbitrary<Date> =>
  fc.date({
    min: new Date('1960-01-01T12:00:00Z'),
    max: new Date('2022-12-31T12:00:00Z'),
    noInvalidDate: true,
  })

/** Conjunto de dias de uma turma: de 1 a 7, sem repetição. */
export const classDays = (): fc.Arbitrary<Weekday[]> =>
  fc.uniqueArray(weekday(), { minLength: 1, maxLength: 7 })

/**
 * Tabela de preços **coerente** com a quantidade de dias da turma.
 *
 * Cobre de 1 até a quantidade de dias, e não impõe proporcionalidade — o
 * valor de 2 dias pode ser menor que o dobro do de 1 dia, que é como escolas
 * de fato cobram.
 */
export const priceTableFor = (
  dayCount: number,
): fc.Arbitrary<{ dayCount: number; amount: number }[]> =>
  fc
    .array(fc.integer({ min: 0, max: 100_000 }), { minLength: dayCount, maxLength: dayCount })
    .map((amounts) =>
      amounts.map((amount, index) => ({ dayCount: index + 1, amount })),
    )

/** Turma com dias e tabela de preços coerentes entre si. */
export const classWithPrices = (): fc.Arbitrary<{
  days: Weekday[]
  prices: { dayCount: number; amount: number }[]
}> =>
  classDays().chain((days) =>
    priceTableFor(days.length).map((prices) => ({ days, prices })),
  )

/**
 * Estado de valor de matrícula, com e sem pendência.
 *
 * Inclui deliberadamente datas de referência **antes, exatamente em cima e
 * depois** da vigência — o ponto exato da virada é onde `amountInForce`
 * quebraria.
 */
export const amountStateWithReference = (): fc.Arbitrary<{
  state: {
    monthlyAmount: number
    nextAmount: number | null
    nextAmountEffectiveFrom: Date | null
  }
  reference: Date
  position: 'before' | 'exact' | 'after' | 'none'
}> =>
  fc
    .record({
      monthlyAmount: cents(),
      nextAmount: cents(),
      year: fc.integer({ min: 2025, max: 2030 }),
      month: fc.integer({ min: 0, max: 11 }),
      position: fc.constantFrom('before' as const, 'exact' as const, 'after' as const, 'none' as const),
    })
    .map(({ monthlyAmount, nextAmount, year, month, position }) => {
      const effective = new Date(Date.UTC(year, month, 1, 0, 0, 0))

      if (position === 'none') {
        return {
          state: { monthlyAmount, nextAmount: null, nextAmountEffectiveFrom: null },
          reference: effective,
          position,
        }
      }

      const offset = position === 'before' ? -1 : position === 'exact' ? 0 : 1
      const reference = new Date(effective.getTime() + offset * 86_400_000)

      return {
        state: { monthlyAmount, nextAmount, nextAmountEffectiveFrom: effective },
        reference,
        position,
      }
    })

// =============================================================================
// U3 — FINANCEIRO
// =============================================================================

/**
 * Conjunto de pagamentos de um mês, **com estornados misturados**.
 *
 * A mistura é o ponto: um gerador que só produzisse pagamentos ativos nunca
 * encontraria o erro de somar estornos, que é o que inflaria a receita do
 * período — justamente o número que o cliente confere no fim do mês.
 */
export const paymentSet = (): fc.Arbitrary<
  { amount: Cents; reversedAt: Date | null }[]
> =>
  fc.array(
    fc.record({
      amount: cents(),
      reversedAt: fc.option(realisticDate(), { nil: null }),
    }),
    { minLength: 0, maxLength: 12 },
  )

/**
 * Cenário completo de situação do mês.
 *
 * Cobre as quatro posições que importam, em vez de sortear números soltos:
 *
 *   settled  soma dos ativos >= valor em vigor
 *   partial  soma dos ativos entre zero e o valor
 *   open     nenhum pagamento ativo
 *   exempt   valor em vigor ZERO e nenhum pagamento
 *
 * ⚠️ O caso `exempt` existe por um motivo específico: é ele que pega a
 * inversão da ordem dos ramos em `settlementOf`. Com a comparação numérica
 * antes da verificação de lista vazia, `0 >= 0` classificaria uma matrícula
 * isenta e sem pagamento como quitada.
 */
export const settlementScenario = (): fc.Arbitrary<{
  payments: { amount: Cents; reversedAt: Date | null }[]
  amountInForce: Cents
  expected: 'SETTLED' | 'PARTIAL' | 'OPEN'
}> =>
  fc
    .record({
      kind: fc.constantFrom(
        'settled' as const,
        'partial' as const,
        'open' as const,
        'exempt' as const,
      ),
      amountInForce: fc.integer({ min: 1000, max: 100_000 }),
      extra: fc.integer({ min: 0, max: 20_000 }),
      reversedNoise: fc.array(cents(), { minLength: 0, maxLength: 3 }),
    })
    .map(({ kind, amountInForce, extra, reversedNoise }) => {
      // Estornos entram em todos os cenários: eles nunca podem alterar o
      // resultado, e é exatamente isso que se quer verificar.
      const noise = reversedNoise.map((amount) => ({
        amount,
        reversedAt: new Date(Date.UTC(2026, 0, 15, 12)),
      }))

      switch (kind) {
        case 'settled':
          return {
            payments: [{ amount: amountInForce + extra, reversedAt: null }, ...noise],
            amountInForce,
            expected: 'SETTLED' as const,
          }

        case 'partial': {
          // Ao menos um centavo e ao menos um centavo faltando.
          const paid = Math.max(1, Math.floor(amountInForce / 2))
          return {
            payments: [{ amount: paid, reversedAt: null }, ...noise],
            amountInForce,
            expected: 'PARTIAL' as const,
          }
        }

        case 'open':
          return { payments: [...noise], amountInForce, expected: 'OPEN' as const }

        case 'exempt':
          return { payments: [...noise], amountInForce: 0, expected: 'OPEN' as const }
      }
    })

/**
 * Matrícula com alteração de valor, e dois meses ao redor da vigência.
 *
 * ⚠️ É o gerador da propriedade P-06 — a que pega o erro mais caro da unidade:
 * comparar o pagamento de um mês com o valor em vigor de **outro**.
 *
 * Produz um mês anterior e um posterior à vigência, com valores diferentes,
 * para que usar o valor errado mude o resultado de forma detectável.
 */
export const amountHistory = (): fc.Arbitrary<{
  earlierMonth: Date
  laterMonth: Date
  earlierAmount: Cents
  laterAmount: Cents
}> =>
  fc
    .record({
      year: fc.integer({ min: 2026, max: 2030 }),
      month: fc.integer({ min: 1, max: 10 }),
      earlierAmount: fc.integer({ min: 1000, max: 50_000 }),
      increase: fc.integer({ min: 500, max: 20_000 }),
    })
    .map(({ year, month, earlierAmount, increase }) => ({
      earlierMonth: new Date(Date.UTC(year, month - 1, 1, 12)),
      laterMonth: new Date(Date.UTC(year, month, 1, 12)),
      earlierAmount,
      // Sempre diferente: valores iguais tornariam a propriedade vazia.
      laterAmount: earlierAmount + increase,
    }))

/** Despesas com categorias variadas, para agrupamento e somatória. */
export const expenseSet = (): fc.Arbitrary<{ amount: Cents; categoryId: string }[]> =>
  fc.array(
    fc.record({
      amount: cents(),
      categoryId: fc.constantFrom('cat-1', 'cat-2', 'cat-3', 'cat-4'),
    }),
    { minLength: 0, maxLength: 40 },
  )

/**
 * Meses imediatamente antes, igual e depois da data de corte.
 *
 * A comparação da RN-135 é por **mês**, não por dia: um pagamento de março com
 * corte em 15 de março é anterior ao corte, porque março inteiro ficou na
 * planilha. O caso `same` é o que verifica isso.
 */
export const referenceMonthAroundCutoff = (): fc.Arbitrary<{
  referenceMonth: Date
  cutoff: Date
  expectedBefore: boolean
}> =>
  fc
    .record({
      year: fc.integer({ min: 2026, max: 2030 }),
      month: fc.integer({ min: 1, max: 10 }),
      cutoffDay: fc.integer({ min: 1, max: 28 }),
      position: fc.constantFrom('before' as const, 'same' as const, 'after' as const),
    })
    .map(({ year, month, cutoffDay, position }) => {
      const cutoff = new Date(Date.UTC(year, month, cutoffDay, 12))

      const offset = position === 'before' ? -1 : position === 'same' ? 0 : 1
      const referenceMonth = new Date(Date.UTC(year, month + offset, 1, 12))

      return { referenceMonth, cutoff, expectedBefore: position === 'before' }
    })

// =============================================================================
// U4 — COBRANÇA E RELATÓRIOS
// =============================================================================

/**
 * Matrículas com dia de vencimento em toda a faixa.
 *
 * A faixa vai até 31 de propósito: 29, 30 e 31 são os dias que não existem em
 * todo mês, e é neles que a RN-140 é exercitada.
 */
export const enrollmentWithDueDay = (): fc.Arbitrary<{
  active: boolean
  startedAt: Date
  endedAt: Date | null
  dueDay: number
}> =>
  fc
    .record({
      dueDay: fc.integer({ min: 1, max: 31 }),
      startYear: fc.integer({ min: 2025, max: 2027 }),
      startMonth: fc.integer({ min: 0, max: 11 }),
      ended: fc.boolean(),
      active: fc.boolean(),
    })
    .map(({ dueDay, startYear, startMonth, ended, active }) => ({
      active,
      startedAt: new Date(Date.UTC(startYear, startMonth, 1, 12)),
      endedAt: ended ? new Date(Date.UTC(startYear + 1, startMonth, 1, 12)) : null,
      dueDay,
    }))

/**
 * Meses com contagem de dias diferente.
 *
 * Inclui fevereiro comum e bissexto, e meses de 30 e 31 dias — os quatro casos
 * em que `resolveDueDate` pode errar.
 */
export const monthWithFewDays = (): fc.Arbitrary<{ month: Date; lastDay: number }> =>
  fc.constantFrom(
    { month: new Date(Date.UTC(2026, 1, 1, 12)), lastDay: 28 },
    { month: new Date(Date.UTC(2028, 1, 1, 12)), lastDay: 29 },
    { month: new Date(Date.UTC(2026, 3, 1, 12)), lastDay: 30 },
    { month: new Date(Date.UTC(2026, 0, 1, 12)), lastDay: 31 },
  )

/**
 * As quatro combinações de contato de um aluno.
 *
 * Nenhuma é preenchimento: três têm regra distinta de destinatário e a quarta
 * é o caso sem destinatário (RN-152).
 */
export const studentContacts = (): fc.Arbitrary<{
  student: {
    name: string
    phone: string | null
    guardianName: string | null
    guardianPhone: string | null
  }
  expected: 'GUARDIAN' | 'STUDENT' | null
}> =>
  fc
    .record({
      hasOwn: fc.boolean(),
      hasGuardian: fc.boolean(),
      name: fc.constantFrom('Joãozinho', 'Maria', 'Pedro'),
    })
    .map(({ hasOwn, hasGuardian, name }) => ({
      student: {
        name,
        phone: hasOwn ? '11988887777' : null,
        guardianName: hasGuardian ? 'Responsável' : null,
        guardianPhone: hasGuardian ? '11977776666' : null,
      },
      // O responsável tem precedência sempre que existir, em qualquer idade.
      expected: hasGuardian ? ('GUARDIAN' as const) : hasOwn ? ('STUDENT' as const) : null,
    }))

/**
 * Mistura de pagamentos: mensalidades, taxas, retroativos e estornos.
 *
 * A mistura é o ponto — cada tipo tem regra de atribuição diferente, e uma
 * lista homogênea nunca encontraria a exceção que falta.
 */
export const paymentMix = (): fc.Arbitrary<
  {
    type: 'MONTHLY_FEE' | 'ENROLLMENT_FEE'
    amount: Cents
    paidAt: Date
    referenceMonth: Date | null
    reversedAt: Date | null
    classId: string
  }[]
> =>
  fc.array(
    fc
      .record({
        isFee: fc.boolean(),
        amount: cents(),
        month: fc.integer({ min: 0, max: 11 }),
        year: fc.constantFrom(2025, 2026),
        reversed: fc.boolean(),
        classId: fc.constantFrom('c1', 'c2', 'c3'),
      })
      .map(({ isFee, amount, month, year, reversed, classId }) => ({
        type: isFee ? ('ENROLLMENT_FEE' as const) : ('MONTHLY_FEE' as const),
        amount,
        paidAt: new Date(Date.UTC(year, month, 15, 12)),
        referenceMonth: isFee ? null : new Date(Date.UTC(year, month, 1, 12)),
        reversedAt: reversed ? new Date(Date.UTC(2026, 6, 1, 12)) : null,
        classId,
      })),
    { minLength: 0, maxLength: 25 },
  )

/**
 * Textos de cobrança, com marcadores válidos, inválidos e ausentes.
 *
 * Alimenta a propriedade de que `renderTemplate` **nunca falha** (RN-154).
 */
export const templateText = (): fc.Arbitrary<string> =>
  fc.constantFrom(
    'Olá! Mensalidade do {aluno}, {valor}, vence em {vencimento}.',
    'Sem marcador nenhum.',
    '{aluno} {valor} {vencimento} {turma} {mes}',
    'Marcador errado: {Aluno} e {nome}.',
    'Chave vazia: {} e solta: { }.',
    '{aluno} {aluno} {aluno}',
    '',
    '{{aluno}}',
  )
