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
      className="header-scroll-shadow sticky top-0 z-10 border-b border-border bg-surface shadow-sticky"
      data-testid="app-header"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 px-4 py-3 lg:max-w-[78rem]">
        <div className="flex items-center justify-between gap-3">
          <p className="text-section font-bold tracking-tight text-primary">Vôlei UP</p>

          <p className="truncate text-label text-on-surface-muted" data-testid="app-header-user-name">
            {userName}
          </p>
        </div>

        {/*
          ⚠️ A ORDEM AQUI É ORDEM DE TABULAÇÃO, não arranjo visual.

          Antes, o seletor de filial e o botão "Sair" vinham no DOM ANTES da
          navegação. Em toda página, a primeira parada de Tab de quem usa
          teclado era o botão mais destrutivo do sistema — para só então
          alcançar os links que a pessoa queria.

          Navegação primeiro. Sair por último, onde deve estar.
        */}
        <div className="flex items-center justify-between gap-3">
          <RoleNavigation role={role} />

          <div className="flex items-center gap-2">
            {showBranchSelector && (
              <BranchSelector branches={branches} activeBranchId={activeBranchId} />
            )}
            <SignOutButton />
          </div>
        </div>
      </div>
    </header>
  )
}
