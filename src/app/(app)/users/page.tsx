import { requireOwner } from '@/lib/auth'
import { findAllUsers } from '@/lib/db/users'
import { findActiveBranches } from '@/lib/db/branches'
import { UserManagement } from '@/components/app/UserManagement'

/**
 * Tela de gestão de acessos — US-02.
 *
 * `requireOwner` é chamada aqui **e** dentro de cada ação (RN-22). Esta
 * protege a renderização; aquelas protegem as operações. O professor que
 * navegar direto para `/users` recebe negação antes de qualquer consulta.
 */

export const dynamic = 'force-dynamic'

export default async function UsersPage() {
  await requireOwner()

  const [users, branches] = await Promise.all([findAllUsers(), findActiveBranches()])

  return <UserManagement users={users} branches={branches} />
}
