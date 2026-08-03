import { requireOwner } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { findClasses } from '@/lib/db/classes'
import { findAllUsers } from '@/lib/db/users'
import { ClassManagement } from '@/components/app/ClassManagement'

/**
 * Tela de turmas — US-07.
 *
 * Inclui turmas inativas na lista: reativar uma turma exige encontrá-la, e o
 * rótulo "inativa" já a distingue.
 */

export const dynamic = 'force-dynamic'

export default async function ClassesPage() {
  const branch = await readActiveBranchCookie()
  const { scope } = await requireOwner(branch)

  const [classes, users] = await Promise.all([
    findClasses(scope, { includeInactive: true }),
    findAllUsers(),
  ])

  // Só professores ativos entram na seleção: atribuir uma turma a alguém
  // desativado criaria uma turma que ninguém enxerga.
  const teachers = users
    .filter((user) => user.role === 'TEACHER' && user.active)
    .map((user) => ({ id: user.id, name: user.name }))

  return <ClassManagement classes={classes} teachers={teachers} />
}
