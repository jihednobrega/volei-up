/**
 * =============================================================================
 * MASSA DE DEMONSTRAÇÃO
 * =============================================================================
 *
 * Popula o banco com dados fictícios que exercitam os casos que o cliente
 * precisa **ver** para entender o produto.
 *
 * ---------------------------------------------------------------------------
 * ⚠️ NUNCA RODE ISTO EM PRODUÇÃO
 * ---------------------------------------------------------------------------
 * O arquivo recusa execução quando `APP_ENVIRONMENT` é `production`, e recusa
 * também se já houver aluno cadastrado — não é para "completar" um banco em
 * uso.
 *
 * ---------------------------------------------------------------------------
 * ⚠️ TODAS AS DATAS SÃO RELATIVAS A HOJE
 * ---------------------------------------------------------------------------
 * Uma massa com vencimento fixo em 10/03 demonstra bem em março e mostra tela
 * vazia em agosto. Aqui os vencimentos são calculados a partir da data de
 * execução, para que a seção "Vencimentos de hoje" **tenha conteúdo no dia da
 * apresentação**.
 *
 * ---------------------------------------------------------------------------
 * ⚠️ OS TELEFONES SÃO INVÁLIDOS DE PROPÓSITO
 * ---------------------------------------------------------------------------
 * O botão "Avisar" abre o WhatsApp **de verdade**. Com número real na massa,
 * uma cobrança fictícia chegaria a uma pessoa real durante a apresentação.
 *
 * Os números usam o prefixo 5555 e não correspondem a linha alguma: o cliente
 * vê o fluxo e a mensagem pronta, sem risco.
 *
 * ---------------------------------------------------------------------------
 * O QUE A MASSA MOSTRA
 * ---------------------------------------------------------------------------
 *   • Joãozinho treina SÓ NA TERÇA; Maria treina terça E quinta   <- o pedido
 *   • Alguém vencendo hoje, com e sem contato cadastrado
 *   • Um mês parcial, exibindo "Faltam R$ 50,00"
 *   • Um aluno isento, que não é cobrado nem aparece como devedor
 *   • Um inadimplente de dois meses
 *   • Receita distribuída entre três turmas
 *   • Despesas do mês, com resultado positivo
 * =============================================================================
 */

import { PrismaClient, type Weekday } from '@prisma/client'

const prisma = new PrismaClient()

// Telefones fictícios. O prefixo 5555 não corresponde a linha alguma.
const FAKE_PHONE = '11955550001'
const FAKE_GUARDIAN_PHONE = '11955550002'

const TODAY = new Date()
const YEAR = TODAY.getUTCFullYear()
const MONTH = TODAY.getUTCMonth()
const TODAY_DAY = TODAY.getUTCDate()

/** Primeiro dia de um mês, deslocado a partir do mês corrente. */
function monthOffset(offset: number): Date {
  return new Date(Date.UTC(YEAR, MONTH + offset, 1, 12, 0, 0))
}

function dateInMonth(offset: number, day: number): Date {
  return new Date(Date.UTC(YEAR, MONTH + offset, day, 12, 0, 0))
}

function birthDate(yearsAgo: number): Date {
  return new Date(Date.UTC(YEAR - yearsAgo, 3, 15, 12, 0, 0))
}

async function main() {
  guardAgainstProduction()

  const branch = await prisma.branch.findFirst({ orderBy: { createdAt: 'asc' } })
  if (branch === null) {
    throw new Error('Rode `pnpm db:seed` antes: a filial padrão não existe.')
  }

  const existing = await prisma.student.count({ where: { branchId: branch.id } })
  if (existing > 0) {
    console.log(`• Já existem ${existing} alunos. Nada a fazer.`)
    console.log('  Para recomeçar do zero: pnpm db:reset && pnpm db:seed && pnpm db:seed:demo')
    return
  }

  const teacher = await seedTeacher(branch.id)
  const classes = await seedClasses(branch.id, teacher.id)
  const students = await seedStudents(branch.id)
  const enrollments = await seedEnrollments(branch.id, classes, students)
  await seedPayments(branch.id, enrollments)
  await seedExpenses(branch.id)
  await seedClientDemoOwner(branch.id)

  console.log('')
  console.log('✓ Massa de demonstração criada.')
  console.log('')
  console.log('  Professor: professor@escolaup.local / TrocarNoPrimeiroAcesso1')
  console.log('  Cliente:   admin@voleiup.com / voleiup123')
  console.log('')
  console.log('  O que conferir na apresentação:')
  console.log('   • Tela inicial do dono — vencimentos DE HOJE, com e sem telefone')
  console.log('   • Turma Intermediária, terça  — Joãozinho e Maria')
  console.log('   • Turma Intermediária, quinta — SÓ Maria')
  console.log('   • Ficha do Pedro — mês parcial, "Faltam R$ 50,00"')
  console.log('   • Relatórios — inadimplência da Ana, 2 meses; Lucas isento')
}

/** ⚠️ A primeira linha de defesa: este arquivo não roda em produção. */
function guardAgainstProduction() {
  if (process.env['APP_ENVIRONMENT'] === 'production') {
    throw new Error(
      'RECUSADO: massa de demonstração não roda em produção. ' +
        'Dados fictícios num banco real são impossíveis de separar depois.',
    )
  }
}

async function seedTeacher(branchId: string) {
  const { hash } = await import('@node-rs/argon2')

  return prisma.user.create({
    data: {
      name: 'Carlos Professor',
      email: 'professor@escolaup.local',
      passwordHash: await hash('TrocarNoPrimeiroAcesso1'),
      role: 'TEACHER',
      mustChangePassword: true,
      branches: { create: { branchId } },
    },
  })
}

/**
 * Acesso do cliente para validação — credenciais fixas, sem exigir troca de
 * senha no primeiro login. Diferente do dono da semente de instalação
 * (`seed.ts`), este usuário existe só para visualização da demonstração.
 */
async function seedClientDemoOwner(branchId: string) {
  const { hash } = await import('@node-rs/argon2')

  const existing = await prisma.user.findUnique({ where: { email: 'admin@voleiup.com' } })
  if (existing !== null) return existing

  return prisma.user.create({
    data: {
      name: 'Cliente (demonstração)',
      email: 'admin@voleiup.com',
      passwordHash: await hash('voleiup123'),
      role: 'OWNER',
      mustChangePassword: false,
      branches: { create: { branchId } },
    },
  })
}

async function seedClasses(branchId: string, teacherId: string) {
  async function create(
    name: string,
    level: string,
    schedule: string,
    days: Weekday[],
    prices: { dayCount: number; amount: number }[],
  ) {
    return prisma.class.create({
      data: {
        branchId,
        name,
        level,
        schedule,
        teacherId,
        days: { create: days.map((weekday) => ({ weekday })) },
        prices: { create: prices },
      },
    })
  }

  const intermediate = await create(
    'Intermediária',
    'Intermediário',
    '19h às 20h30',
    ['TUESDAY', 'THURSDAY'],
    // Não proporcional de propósito: dois dias custam menos que o dobro,
    // que é a política real de escolas.
    [
      { dayCount: 1, amount: 12000 },
      { dayCount: 2, amount: 18000 },
    ],
  )

  const beginner = await create(
    'Iniciante',
    'Iniciante',
    '18h às 19h',
    ['MONDAY', 'WEDNESDAY'],
    [
      { dayCount: 1, amount: 10000 },
      { dayCount: 2, amount: 15000 },
    ],
  )

  const advanced = await create(
    'Avançada',
    'Avançado',
    '20h30 às 22h',
    ['TUESDAY', 'THURSDAY'],
    [
      { dayCount: 1, amount: 14000 },
      { dayCount: 2, amount: 21000 },
    ],
  )

  return { intermediate, beginner, advanced }
}

async function seedStudents(branchId: string) {
  async function create(
    name: string,
    years: number,
    options: { phone?: string; guardian?: boolean } = {},
  ) {
    const isMinor = years < 18

    return prisma.student.create({
      data: {
        branchId,
        name,
        birthDate: birthDate(years),
        phone: options.phone ?? null,
        // RN-56: menor de idade exige os três dados do responsável.
        guardianName: isMinor ? `Responsável de ${name.split(' ')[0]}` : null,
        guardianPhone: isMinor ? FAKE_GUARDIAN_PHONE : null,
        guardianCpf: isMinor ? '52998224725' : null,
      },
    })
  }

  return {
    joao: await create('Joãozinho Silva', 12),
    maria: await create('Maria Oliveira', 14),
    pedro: await create('Pedro Santos', 16),
    ana: await create('Ana Costa', 15),
    lucas: await create('Lucas Ferreira', 13),
    bruna: await create('Bruna Almeida', 20, { phone: FAKE_PHONE }),
    // ⚠️ Adulto SEM telefone: exercita o caso "sem contato", em que o botão
    // leva à ficha em vez de sumir (RN-152).
    rafael: await create('Rafael Souza', 22),
  }
}

type Classes = Awaited<ReturnType<typeof seedClasses>>
type Students = Awaited<ReturnType<typeof seedStudents>>

async function seedEnrollments(branchId: string, classes: Classes, students: Students) {
  async function enroll(
    studentId: string,
    classId: string,
    days: Weekday[],
    monthlyAmount: number,
    dueDay: number,
    monthsAgo: number,
  ) {
    return prisma.enrollment.create({
      data: {
        branchId,
        studentId,
        classId,
        monthlyAmount,
        dueDay,
        startedAt: monthOffset(-monthsAgo),
        days: { create: days.map((weekday) => ({ weekday })) },
      },
    })
  }

  // ⚠️ O CASO QUE O CLIENTE DESCREVEU, LITERALMENTE:
  // "Joãozinho pode se matricular na turma intermediária só na terça,
  //  só na quinta, ou nos dois dias."
  const joao = await enroll(
    students.joao.id,
    classes.intermediate.id,
    ['TUESDAY'],
    12000,
    // Vence HOJE — faz a primeira seção da tela inicial ter conteúdo.
    TODAY_DAY,
    3,
  )

  const maria = await enroll(
    students.maria.id,
    classes.intermediate.id,
    ['TUESDAY', 'THURSDAY'],
    18000,
    TODAY_DAY,
    3,
  )

  // Mês parcial: mostra "Faltam R$ 50,00" na ficha e na inadimplência.
  const pedro = await enroll(
    students.pedro.id,
    classes.advanced.id,
    ['TUESDAY', 'THURSDAY'],
    21000,
    5,
    4,
  )

  // Inadimplente de dois meses.
  const ana = await enroll(students.ana.id, classes.advanced.id, ['TUESDAY'], 14000, 5, 4)

  // ⚠️ Isento (valor zero): não aparece em vencimento nem em inadimplência.
  const lucas = await enroll(
    students.lucas.id,
    classes.beginner.id,
    ['MONDAY', 'WEDNESDAY'],
    0,
    TODAY_DAY,
    2,
  )

  const bruna = await enroll(
    students.bruna.id,
    classes.beginner.id,
    ['MONDAY'],
    10000,
    TODAY_DAY,
    2,
  )

  // Adulto sem telefone, vencendo hoje: exercita o caminho "sem contato".
  const rafael = await enroll(
    students.rafael.id,
    classes.beginner.id,
    ['WEDNESDAY'],
    10000,
    TODAY_DAY,
    1,
  )

  return { joao, maria, pedro, ana, lucas, bruna, rafael }
}

type Enrollments = Awaited<ReturnType<typeof seedEnrollments>>

async function seedPayments(branchId: string, enrollments: Enrollments) {
  async function pay(
    enrollmentId: string,
    amount: number,
    monthsAgo: number,
    method: 'PIX' | 'CASH' | 'CARD' | 'TRANSFER' = 'PIX',
  ) {
    return prisma.payment.create({
      data: {
        branchId,
        enrollmentId,
        type: 'MONTHLY_FEE',
        amount,
        paidAt: dateInMonth(-monthsAgo, 5),
        method,
        referenceMonth: monthOffset(-monthsAgo),
      },
    })
  }

  async function fee(enrollmentId: string, amount: number, monthsAgo: number) {
    return prisma.payment.create({
      data: {
        branchId,
        enrollmentId,
        type: 'ENROLLMENT_FEE',
        amount,
        paidAt: dateInMonth(-monthsAgo, 2),
        method: 'PIX',
        // RN-109: a taxa não tem mês de referência.
        referenceMonth: null,
      },
    })
  }

  // Taxas de entrada — aparecem separadas das mensalidades na ficha.
  await fee(enrollments.joao.id, 8000, 3)
  await fee(enrollments.maria.id, 8000, 3)

  // Em dia: três meses pagos.
  for (const monthsAgo of [3, 2, 1]) {
    await pay(enrollments.joao.id, 12000, monthsAgo)
    await pay(enrollments.maria.id, 18000, monthsAgo, 'CASH')
  }

  // Pedro: em dia até o mês passado, e o mês corrente PARCIAL.
  for (const monthsAgo of [4, 3, 2, 1]) {
    await pay(enrollments.pedro.id, 21000, monthsAgo)
  }
  // Faltam R$ 50,00 de R$ 210,00.
  await pay(enrollments.pedro.id, 16000, 0, 'TRANSFER')

  // Ana: parou de pagar há dois meses.
  for (const monthsAgo of [4, 3]) {
    await pay(enrollments.ana.id, 14000, monthsAgo)
  }

  // Bruna: em dia.
  for (const monthsAgo of [2, 1]) {
    await pay(enrollments.bruna.id, 10000, monthsAgo, 'CARD')
  }

  // Rafael entrou mês passado e pagou.
  await pay(enrollments.rafael.id, 10000, 1)

  // ⚠️ Lucas não tem pagamento algum — e não deve aparecer como devedor,
  // porque é isento. É o caso que prova a RN-147 e a RN-168 na tela.
}

async function seedExpenses(branchId: string) {
  const categories = await prisma.expenseCategory.findMany()

  function categoryId(name: string): string {
    const found = categories.find((category) => category.name === name)
    if (found === undefined) {
      throw new Error(`Categoria "${name}" não encontrada. Rode \`pnpm db:seed\` antes.`)
    }
    return found.id
  }

  const items = [
    { name: 'Aluguel de quadra', description: 'Aluguel da quadra', amount: 120000, day: 5 },
    { name: 'Pagamento de professores', description: 'Professor Carlos', amount: 180000, day: 5 },
    { name: 'Material', description: 'Bolas e rede', amount: 45000, day: 12 },
  ]

  // Dois meses de despesas: dá conteúdo à comparação entre meses.
  for (const monthsAgo of [1, 0]) {
    for (const item of items) {
      await prisma.expense.create({
        data: {
          branchId,
          categoryId: categoryId(item.name),
          description: item.description,
          amount: item.amount,
          spentAt: dateInMonth(-monthsAgo, item.day),
        },
      })
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (error: unknown) => {
    console.error(error)
    await prisma.$disconnect()
    process.exit(1)
  })
