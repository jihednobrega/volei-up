import type { Role } from '@prisma/client'
import { RoleNavigation } from './RoleNavigation'

/**
 * Barra de atalhos fixa no rodapé do mobile — só existe abaixo de `lg`, onde
 * o polegar alcança sem esforço (NFR-46). No desktop a mesma lista já mora
 * na sidebar.
 *
 * `pb-24` em `<main>` (ver `layout.tsx`) já reserva espaço para esta barra
 * não cobrir o fim do conteúdo.
 */

export function BottomNav({ role }: { role: Role }) {
  return (
    <nav
      aria-label="Atalhos"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface py-1 shadow-sticky lg:hidden"
      data-testid="bottom-nav"
    >
      <RoleNavigation role={role} variant="bottom" />
    </nav>
  )
}
