'use client'

import { useEffect, useRef, useState } from 'react'
import { Menu, X } from 'lucide-react'
import type { Role } from '@prisma/client'
import { RoleNavigation } from './RoleNavigation'

/**
 * Botão de menu do cabeçalho mobile — abre a navegação completa (variante
 * `menu`) num painel claro, em vez da lista horizontal antiga.
 *
 * Mesmo padrão de `UserMenu.tsx`: fecha ao clicar fora ou `Escape`.
 */

export function MobileNavMenu({ role }: { role: Role }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={open ? 'Fechar menu' : 'Abrir menu'}
        className="flex min-h-touch min-w-touch items-center justify-center rounded-full text-on-primary transition-colors hover:bg-white/10"
        data-testid="mobile-nav-menu-trigger"
      >
        {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-full left-0 z-20 mt-2 min-w-52 rounded-card border border-border bg-surface p-2 shadow-raised"
          data-testid="mobile-nav-menu-panel"
        >
          <RoleNavigation role={role} variant="menu" onNavigate={() => setOpen(false)} />
        </div>
      )}
    </div>
  )
}
