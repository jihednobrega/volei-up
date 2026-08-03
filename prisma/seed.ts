/**
 * =============================================================================
 * SEMENTE DE INSTALAÇÃO
 * =============================================================================
 *
 * Prepara um banco vazio para o primeiro uso. É **idempotente**: rodar duas
 * vezes não duplica nada e não sobrescreve dado existente.
 *
 * A idempotência não é zelo excessivo. Este arquivo roda em implantação, e uma
 * segunda execução acidental sobre um banco de produção não pode recriar o
 * dono nem redefinir a senha dele.
 *
 * ---------------------------------------------------------------------------
 * O QUE ELE CRIA
 * ---------------------------------------------------------------------------
 *   U1  filial padrão (RN-46) e o primeiro usuário dono
 *   U3  as quatro categorias de despesa de cada filial (RN-129)
 *   U3  a data de corte, SOMENTE se `CUTOFF_DATE` estiver definida (RN-133)
 *
 * ⚠️ A data de corte é a fronteira contratual do INV-07 e **não tem tela**
 * (RN-134). Ela entra por aqui, uma única vez, na entrada em produção.
 * =============================================================================
 */

import { PrismaClient } from '@prisma/client'
import { hash } from '@node-rs/argon2'

// Fonte única do texto padrão: a semente grava e a ação "restaurar padrão"
// devolve exatamente este mesmo texto (RN-146).
import { DEFAULT_BILLING_MESSAGE } from '../src/lib/domain/billing'

const prisma = new PrismaClient()

/** RN-129, Q8=B — lista curta de propósito. O dono cria o resto conforme precisa. */
const INITIAL_EXPENSE_CATEGORIES = [
  'Aluguel de quadra',
  'Material',
  'Pagamento de professores',
  'Outros',
] as const

const DEFAULT_BRANCH_NAME = 'Unidade Principal'


async function main() {
  const branch = await seedDefaultBranch()
  await seedFirstOwner(branch.id)
  await seedExpenseCategories()
  await seedBillingTemplates()
  await seedCutoffDate()
}

/**
 * RN-46 — filial padrão.
 *
 * O sistema precisa operar sem exigir configuração inicial. Sem esta filial,
 * o primeiro acesso do dono cairia numa tela pedindo que ele cadastre uma
 * unidade antes de fazer qualquer coisa — sobre um recurso que ele nem pediu.
 */
async function seedDefaultBranch() {
  const existing = await prisma.branch.findFirst({ orderBy: { createdAt: 'asc' } })

  if (existing !== null) {
    console.log(`• Filial já existe: ${existing.name}`)
    return existing
  }

  const branch = await prisma.branch.create({ data: { name: DEFAULT_BRANCH_NAME } })
  console.log(`✓ Filial criada: ${branch.name}`)
  return branch
}

/**
 * Primeiro dono.
 *
 * ⚠️ `mustChangePassword` verdadeiro (RN-05): a senha da semente é de uso
 * único. Sem isso, a senha definida na implantação continuaria valendo
 * indefinidamente, e ela costuma passar por canal inseguro.
 */
async function seedFirstOwner(branchId: string) {
  const ownerCount = await prisma.user.count({ where: { role: 'OWNER' } })

  if (ownerCount > 0) {
    console.log('• Dono já existe — nada a fazer')
    return
  }

  const email = process.env.SEED_OWNER_EMAIL
  const password = process.env.SEED_OWNER_PASSWORD
  const name = process.env.SEED_OWNER_NAME ?? 'Administrador'

  if (email === undefined || password === undefined) {
    console.log(
      '• SEED_OWNER_EMAIL e SEED_OWNER_PASSWORD não definidas — dono não criado',
    )
    return
  }

  const user = await prisma.user.create({
    data: {
      name,
      email: email.trim().toLowerCase(),
      passwordHash: await hash(password),
      role: 'OWNER',
      mustChangePassword: true,
      branches: { create: { branchId } },
    },
  })

  console.log(`✓ Dono criado: ${user.email} — troca de senha obrigatória no 1º acesso`)
}

/**
 * RN-129 — categorias iniciais, por filial.
 *
 * Percorre todas as filiais, não só a padrão: uma filial criada depois da
 * implantação também precisa das categorias, e esta semente é o único lugar
 * que as conhece.
 */
async function seedExpenseCategories() {
  const branches = await prisma.branch.findMany({ select: { id: true, name: true } })

  for (const branch of branches) {
    for (const name of INITIAL_EXPENSE_CATEGORIES) {
      // `upsert` sobre a chave única (branchId, name) — RN-130. É o que torna
      // a semente segura de repetir.
      await prisma.expenseCategory.upsert({
        where: { branchId_name: { branchId: branch.id, name } },
        update: {},
        create: { branchId: branch.id, name, isSystem: true },
      })
    }
    console.log(`✓ Categorias de despesa garantidas em: ${branch.name}`)
  }
}

/**
 * RN-146 — texto de cobrança por filial.
 *
 * ⚠️ `update: {}` no `upsert`: se o dono já personalizou o texto, a semente
 * **não o sobrescreve**. Rodar a semente de novo numa instalação em uso não
 * pode desfazer a escrita dele.
 */
async function seedBillingTemplates() {
  const branches = await prisma.branch.findMany({ select: { id: true, name: true } })

  for (const branch of branches) {
    await prisma.billingMessageTemplate.upsert({
      where: { branchId: branch.id },
      update: {},
      create: { branchId: branch.id, body: DEFAULT_BILLING_MESSAGE },
    })
  }

  console.log(`✓ Texto de cobrança garantido em ${branches.length} filial(is)`)
}

/**
 * RN-133 — data de corte.
 *
 * ⚠️ Gravada **uma única vez**. Se já existir, esta função não a toca, nem
 * mesmo com `CUTOFF_DATE` apontando para outro dia.
 *
 * Mover a data para trás faria o sistema passar a afirmar que garante meses
 * que ele nunca teve. Se um dia precisar mudar, que seja uma decisão
 * consciente e assistida — não o efeito colateral de uma variável de ambiente
 * esquecida no painel de implantação.
 */
async function seedCutoffDate() {
  const existing = await prisma.cutoffDate.findFirst()

  if (existing !== null) {
    console.log(`• Data de corte já registrada: ${existing.date.toISOString().slice(0, 10)}`)
    return
  }

  const raw = process.env.CUTOFF_DATE

  if (raw === undefined) {
    console.log('• CUTOFF_DATE não definida — data de corte não registrada')
    return
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    throw new Error(`CUTOFF_DATE inválida: "${raw}". Use o formato AAAA-MM-DD.`)
  }

  // Meio-dia UTC: à meia-noite, a data recuaria um dia ao ser lida em fuso
  // negativo, e a fronteira contratual mudaria de dia sozinha.
  const date = new Date(`${raw}T12:00:00.000Z`)

  if (Number.isNaN(date.getTime())) {
    throw new Error(`CUTOFF_DATE inválida: "${raw}".`)
  }

  const cutoff = await prisma.cutoffDate.create({ data: { date } })
  console.log(`✓ Data de corte registrada: ${cutoff.date.toISOString().slice(0, 10)}`)
  console.log('  A partir desta data o sistema é a fonte de verdade (INV-07).')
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
