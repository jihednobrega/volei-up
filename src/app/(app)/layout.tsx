import { requireUser } from '@/lib/auth'
import { findBranchesOfUser } from '@/lib/db/branches'
import { requiresBranchSelection } from '@/lib/domain/branch'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { AppHeader } from '@/components/app/AppHeader'

/**
 * Layout da área autenticada.
 *
 * A guarda é chamada aqui, e novamente dentro de cada ação. Não é
 * redundância desnecessária: esta protege a renderização da página, aquelas
 * protegem as operações (PS-01, camadas 2 e 3).
 */

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const chosenBranch = await readActiveBranchCookie()
  const { user, scope } = await requireUser(chosenBranch)

  const branches = await findBranchesOfUser(user.id)

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader
        userName={user.name}
        role={user.role}
        branches={branches}
        activeBranchId={scope.active}
        // RN-47: com uma única filial, o seletor não é renderizado.
        showBranchSelector={requiresBranchSelection(scope.allowed)}
      />

      {/* pb generoso: o polegar alcança a metade inferior da tela, e as
          ações principais ficam ali (NFR-46). */}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 pb-24">{children}</main>
    </div>
  )
}
