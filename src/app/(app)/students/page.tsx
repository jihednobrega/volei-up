import { requireOwner } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { findStudents } from '@/lib/db/students'
import { findClasses, findClassById } from '@/lib/db/classes'
import { StudentManagement } from '@/components/app/StudentManagement'

/**
 * Tela de alunos — US-04, US-05, US-09.
 *
 * ⚠️ Rota exclusiva do dono. O professor não tem acesso a dado pessoal de
 * aluno (RN-15, INV-06) — `requireOwner` nega antes de qualquer consulta, e
 * as ações negam de novo por conta própria.
 *
 * A lista inclui inativos: o filtro acontece no aparelho, e reativar alguém
 * exige poder encontrá-lo.
 */

export const dynamic = 'force-dynamic'

export default async function StudentsPage() {
  const branch = await readActiveBranchCookie()
  const { scope } = await requireOwner(branch)

  const [students, classList] = await Promise.all([
    findStudents(scope, { includeInactive: true }),
    findClasses(scope),
  ])

  /*
    A matrícula precisa dos dias e da tabela de preços de cada turma — a
    listagem não traz nenhum dos dois. Buscar o detalhe de cada turma parece
    caro, mas a escola tem poucas turmas, e a alternativa seria carregar isso
    a cada abertura do modal, com o dono esperando na quadra.
  */
  const classes = (
    await Promise.all(classList.map((item) => findClassById(scope, item.id)))
  )
    .filter((detail): detail is NonNullable<typeof detail> => detail !== null)
    .map((detail) => ({
      id: detail.id,
      name: detail.name,
      schedule: detail.schedule,
      days: detail.days,
      prices: detail.prices,
    }))

  return <StudentManagement students={students} classes={classes} />
}
