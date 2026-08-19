import type { Role } from '@prisma/client'
import Image from 'next/image'
import { BranchSelector } from './BranchSelector'
import { MobileNavMenu } from './MobileNavMenu'
import { UserMenu } from './UserMenu'
import { ViewAsSwitch } from './ViewAsSwitch'

const ROLE_LABEL: Record<Role, string> = {
  OWNER: 'Administrador',
  TEACHER: 'Professor',
}

/**
 * Cabeçalho da área autenticada.
 *
 * Componente de servidor: recebe os dados já resolvidos pelo layout, que os
 * obteve através da guarda. Nenhuma consulta acontece aqui.
 */

interface AppHeaderProps {
  readonly userName: string
  /** Papel de EXIBIÇÃO — já considera a pré-visualização (US-19). */
  readonly role: Role
  /** Só o dono tem tela alternativa para pré-visualizar. */
  readonly canPreviewAsTeacher: boolean
  readonly previewingAsTeacher: boolean
  readonly branches: readonly { id: string; name: string }[]
  readonly activeBranchId: string
  /** Decidido no servidor por `requiresBranchSelection` (RN-47). */
  readonly showBranchSelector: boolean
}

export function AppHeader({
  userName,
  role,
  canPreviewAsTeacher,
  previewingAsTeacher,
  branches,
  activeBranchId,
  showBranchSelector,
}: AppHeaderProps) {
  return (
    <>
      {/*
        Mobile: cabeçalho fixo marinho — padrão trazido do mockup de
        referência (Claude Design). Só existe abaixo de `lg`; no desktop a
        marca e a navegação moram na coluna lateral (`Sidebar.tsx`) e esta
        faixa branca vira só filial/usuário.

        ⚠️ Não é mais `sticky`: o layout agora só rola dentro de `<main>`
        (o cabeçalho e a sidebar ficam fora da área que rola), então não há
        mais scroll de página inteira contra o qual grudar.
      */}
      <header className="shrink-0 bg-primary shadow-sticky lg:hidden" data-testid="app-header">
        <div className="flex flex-col gap-tight px-4 py-3">
          <div className="flex h-14 items-center justify-between gap-snug">
            <div className="flex h-full items-center gap-tight">
              {/*
                O professor tem uma única rota alcançável ('/') — um botão de
                menu para abrir uma navegação de um item só não serve a
                ninguém. Some por papel, não por espaço: se um dia o
                professor ganhar uma segunda rota, esta condição volta a
                mostrar o menu para ele.
              */}
              {role !== 'TEACHER' && <MobileNavMenu role={role} />}
              {/* Ocupa 100% da altura da linha, não um tamanho fixo em px. */}
              <div className="relative h-full aspect-square shrink-0">
                <Image
                  src="/volei-up-logo.png"
                  alt="Vôlei UP"
                  fill
                  sizes="56px"
                  className="object-contain"
                  priority
                />
              </div>
            </div>

            <UserMenu
              userName={userName}
              roleLabel={ROLE_LABEL[role]}
              variant="inverse"
              data-testid="mobile-user-menu"
            />
          </div>

          {/*
            ⚠️ A ORDEM AQUI É ORDEM DE TABULAÇÃO, não arranjo visual.

            O seletor de filial vem no DOM depois da navegação — a primeira
            parada de Tab de quem usa teclado é a navegação, não um controle
            secundário.
          */}
          {(showBranchSelector || canPreviewAsTeacher) && (
            <div className="flex items-center gap-snug">
              {showBranchSelector && (
                <BranchSelector branches={branches} activeBranchId={activeBranchId} />
              )}
              {canPreviewAsTeacher && (
                <ViewAsSwitch previewingAsTeacher={previewingAsTeacher} variant="inverse" />
              )}
            </div>
          )}
        </div>
      </header>

      {/* Desktop: faixa branca acima do conteúdo — filial e usuário. */}
      <div
        className="hidden shrink-0 items-center justify-between gap-snug border-b border-border bg-surface px-8 py-3 lg:flex"
        data-testid="app-topbar"
      >
        <div className="flex items-center gap-snug">
          {showBranchSelector && (
            <BranchSelector
              branches={branches}
              activeBranchId={activeBranchId}
              data-testid="desktop-branch-selector-select"
            />
          )}
          {canPreviewAsTeacher && (
            <ViewAsSwitch previewingAsTeacher={previewingAsTeacher} />
          )}
        </div>

        <UserMenu
          userName={userName}
          roleLabel={ROLE_LABEL[role]}
          variant="default"
          data-testid="desktop-user-menu"
        />
      </div>
    </>
  )
}
