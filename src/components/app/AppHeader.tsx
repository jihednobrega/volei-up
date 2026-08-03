import type { Role } from '@prisma/client'
import { BranchSelector } from './BranchSelector'
import { RoleNavigation } from './RoleNavigation'
import { SignOutButton } from './SignOutButton'

/**
 * Cabeçalho da área autenticada.
 *
 * Componente de servidor: recebe os dados já resolvidos pelo layout, que os
 * obteve através da guarda. Nenhuma consulta acontece aqui.
 */

interface AppHeaderProps {
  readonly userName: string
  readonly role: Role
  readonly branches: readonly { id: string; name: string }[]
  readonly activeBranchId: string
  /** Decidido no servidor por `requiresBranchSelection` (RN-47). */
  readonly showBranchSelector: boolean
}

export function AppHeader({
  userName,
  role,
  branches,
  activeBranchId,
  showBranchSelector,
}: AppHeaderProps) {
  return (
    <header
      className="sticky top-0 z-10 border-b border-border bg-surface"
      data-testid="app-header"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-lg font-semibold text-primary">Vôlei UP</p>

          <div className="flex items-center gap-2">
            {showBranchSelector && (
              <BranchSelector branches={branches} activeBranchId={activeBranchId} />
            )}
            <SignOutButton />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <RoleNavigation role={role} />
          <p className="truncate text-sm text-on-surface-muted" data-testid="app-header-user-name">
            {userName}
          </p>
        </div>
      </div>
    </header>
  )
}
