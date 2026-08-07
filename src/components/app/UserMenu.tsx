'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { signOutAction } from '@/lib/actions/auth'

/**
 * Usuário + "Sair" — um único botão que abre um menu, não dois controles
 * lado a lado.
 *
 * Fica no cabeçalho mobile (fundo marinho) e na faixa branca do desktop —
 * daí `variant`, que troca as cores do gatilho para continuar legível nos
 * dois fundos sem duplicar o componente inteiro.
 */

interface UserMenuProps {
  readonly userName: string
  readonly roleLabel: string
  readonly variant?: 'inverse' | 'default'
  readonly 'data-testid'?: string
}

export function UserMenu({
  userName,
  roleLabel,
  variant = 'default',
  'data-testid': testId = 'user-menu',
}: UserMenuProps) {
  const [open, setOpen] = useState(false)
  const [isSigningOut, startSignOut] = useTransition()
  const containerRef = useRef<HTMLDivElement>(null)
  const isInverse = variant === 'inverse'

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
        className={[
          'flex min-h-touch items-center gap-tight rounded-full py-1 pr-2 pl-2 transition-colors',
          isInverse ? 'hover:bg-white/10' : 'hover:bg-surface-muted',
        ].join(' ')}
        data-testid={`${testId}-trigger`}
      >
        <span className="flex flex-col items-end">
          <span
            className={[
              'truncate text-label',
              isInverse ? 'text-on-primary' : 'text-on-surface',
            ].join(' ')}
          >
            {userName}
          </span>
          <span className={['text-caption', isInverse ? 'text-brand-200' : 'text-on-surface-muted'].join(' ')}>
            {roleLabel}
          </span>
        </span>
        <Avatar name={userName} size="sm" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-full right-0 z-20 mt-2 min-w-40 rounded-card border border-border bg-surface shadow-raised"
          data-testid={`${testId}-panel`}
        >
          {/*
            ⚠️ Item de lista, não botão — pill/borda aqui reintroduziria um
            segundo controle visualmente destacado dentro de um menu que já
            é o destaque; um item de texto simples é a convenção do próprio
            menu que o abriga.
          */}
          <button
            type="button"
            role="menuitem"
            disabled={isSigningOut}
            onClick={() => startSignOut(() => void signOutAction())}
            className="min-h-touch w-full rounded-full px-3 text-left text-sm font-medium text-on-surface transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:text-on-surface-muted"
            data-testid={`${testId}-signout`}
          >
            {isSigningOut ? 'Saindo…' : 'Sair'}
          </button>
        </div>
      )}
    </div>
  )
}
