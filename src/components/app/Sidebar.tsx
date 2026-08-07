import type { Role } from '@prisma/client'
import Image from 'next/image'
import { RoleNavigation } from './RoleNavigation'

/**
 * Coluna lateral marinha do desktop — arquétipo "Mesa" (C.4).
 *
 * ⚠️ Só existe a partir de `lg`. No mobile o mesmo papel é cumprido pelo
 * cabeçalho fixo em `AppHeader.tsx`; os dois ficam no DOM ao mesmo tempo,
 * cada um escondido pelo breakpoint contrário — decisão puramente CSS, sem
 * detecção de viewport em JS, para não haver flash de layout errado.
 */

interface SidebarProps {
  readonly role: Role
}

export function Sidebar({ role }: SidebarProps) {
  return (
    <aside
      className="hidden h-full w-[220px] shrink-0 flex-col gap-8 overflow-y-auto bg-primary px-4 py-6 lg:flex"
      data-testid="app-sidebar"
    >
      {/* Ocupa 100% da altura da linha reservada a ela, não um tamanho fixo em px. */}
      <div className="relative h-14 aspect-square shrink-0">
        <Image
          src="/volei-up-logo.png"
          alt="Vôlei UP"
          fill
          sizes="56px"
          className="object-contain"
          priority
        />
      </div>

      <RoleNavigation role={role} variant="sidebar" />
    </aside>
  )
}
