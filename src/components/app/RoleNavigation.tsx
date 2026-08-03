'use client'

/**
 * Navegação por perfil — US-19, RF-48.
 *
 * ⚠️ Esconder um item de menu **não é controle de acesso**. Esta navegação
 * existe para não oferecer ao professor caminhos que ele não pode percorrer —
 * é conveniência, não segurança.
 *
 * A proteção real está nas guardas dentro de cada ação (RN-17) e na projeção
 * das consultas (INV-06). Se este arquivo listasse todas as rotas para todos
 * os perfis, o sistema continuaria seguro; ficaria apenas confuso.
 */

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Role } from '@prisma/client'

interface NavItem {
  readonly href: string
  readonly label: string
  readonly roles: readonly Role[]
  readonly testId: string
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: 'Início', roles: ['OWNER', 'TEACHER'], testId: 'nav-home-link' },
  { href: '/students', label: 'Alunos', roles: ['OWNER'], testId: 'nav-students-link' },
  { href: '/classes', label: 'Turmas', roles: ['OWNER'], testId: 'nav-classes-link' },
  { href: '/reports', label: 'Relatórios', roles: ['OWNER'], testId: 'nav-reports-link' },
  { href: '/users', label: 'Acessos', roles: ['OWNER'], testId: 'nav-users-link' },
  { href: '/branches', label: 'Unidades', roles: ['OWNER'], testId: 'nav-branches-link' },
] as const

export function RoleNavigation({ role }: { role: Role }) {
  const pathname = usePathname()
  const items = NAV_ITEMS.filter((item) => item.roles.includes(role))

  return (
    <nav aria-label="Navegação principal" data-testid="role-navigation">
      <ul className="flex items-center gap-1">
        {items.map((item) => {
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={[
                  'inline-flex min-h-touch items-center rounded-lg px-3 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-brand-50 text-primary'
                    : 'text-on-surface-muted hover:bg-brand-50',
                ].join(' ')}
                data-testid={item.testId}
              >
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
