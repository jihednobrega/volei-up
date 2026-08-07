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
import {
  BarChart3,
  Building2,
  GraduationCap,
  Home,
  KeyRound,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

interface NavItem {
  readonly href: string
  readonly label: string
  readonly roles: readonly Role[]
  readonly testId: string
  readonly icon: LucideIcon
  /** `false` para itens de uso ocasional, ausentes da barra de atalhos do rodapé (mobile). */
  readonly inBottomNav?: boolean
}

// Conjunto fechado, um ícone por item — nunca decorativo, sempre com texto
// ao lado (mesmo critério do conjunto de estado/método em StatusIcon.tsx).
const NAV_ITEMS: readonly NavItem[] = [
  { href: '/', label: 'Início', roles: ['OWNER', 'TEACHER'], testId: 'nav-home-link', icon: Home },
  {
    href: '/students',
    label: 'Alunos',
    roles: ['OWNER'],
    testId: 'nav-students-link',
    icon: GraduationCap,
  },
  { href: '/classes', label: 'Turmas', roles: ['OWNER'], testId: 'nav-classes-link', icon: Users },
  {
    href: '/reports',
    label: 'Relatórios',
    roles: ['OWNER'],
    testId: 'nav-reports-link',
    icon: BarChart3,
  },
  {
    href: '/expenses',
    label: 'Despesas',
    roles: ['OWNER'],
    testId: 'nav-expenses-link',
    icon: Wallet,
    inBottomNav: false,
  },
  {
    href: '/users',
    label: 'Acessos',
    roles: ['OWNER'],
    testId: 'nav-users-link',
    icon: KeyRound,
    inBottomNav: false,
  },
  {
    href: '/branches',
    label: 'Unidades',
    roles: ['OWNER'],
    testId: 'nav-branches-link',
    icon: Building2,
    inBottomNav: false,
  },
] as const

type NavVariant = 'sidebar' | 'bottom' | 'menu'

// Um só prefixo por variante fica sem prefixo (`menu`, a mais simples e a
// única que nunca convive no DOM com as outras enquanto fechada) — as
// outras duas SEMPRE estão no DOM (uma escondida por breakpoint via CSS, a
// outra por estado de abertura), e sem prefixo o Playwright em modo estrito
// encontraria mais de um link com o mesmo testid ao mesmo tempo.
const TEST_ID_PREFIX: Record<NavVariant, string> = {
  sidebar: 'sidebar-',
  bottom: 'bottom-',
  menu: '',
}

interface RoleNavigationProps {
  readonly role: Role
  /**
   * `sidebar`: coluna lateral marinha do desktop, lista vertical.
   * `bottom`: barra fixa no rodapé do mobile, ícone em cima e rótulo embaixo.
   * `menu`: lista vertical clara dentro do painel do botão de menu (mobile) —
   * variante padrão.
   */
  readonly variant?: NavVariant
  /** Fecha o painel que a contém (só faz sentido em `menu`). */
  readonly onNavigate?: () => void
}

export function RoleNavigation({ role, variant = 'menu', onNavigate }: RoleNavigationProps) {
  const pathname = usePathname()
  const items = NAV_ITEMS.filter(
    (item) => item.roles.includes(role) && (variant !== 'bottom' || item.inBottomNav !== false),
  )
  const prefix = TEST_ID_PREFIX[variant]

  return (
    <nav aria-label="Navegação principal" data-testid="role-navigation">
      <ul className={LIST_CLASSES[variant]}>
        {items.map((item) => {
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
          const Icon = item.icon

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                {...(onNavigate ? { onClick: onNavigate } : {})}
                className={linkClasses(variant, isActive)}
                data-testid={`${prefix}${item.testId}`}
              >
                {variant === 'bottom' ? (
                  // ⚠️ O destaque de "ativo" fica num selo do tamanho do
                  // conteúdo, não esticado pela coluna inteira — senão vira
                  // um bloco retangular grande com canto quase reto.
                  <span
                    className={[
                      'flex flex-col items-center gap-hair rounded-2xl px-3 py-1 transition-colors',
                      isActive ? 'bg-surface-muted' : '',
                    ].join(' ')}
                  >
                    <Icon size={20} aria-hidden="true" />
                    <span className="text-caption">{item.label}</span>
                  </span>
                ) : (
                  <>
                    <Icon size={18} aria-hidden="true" />
                    {item.label}
                  </>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

const LIST_CLASSES: Record<NavVariant, string> = {
  sidebar: 'flex flex-col gap-hair',
  bottom: 'grid auto-cols-fr grid-flow-col gap-1 px-2',
  menu: 'flex flex-col gap-hair',
}

function linkClasses(variant: NavVariant, isActive: boolean): string {
  if (variant === 'bottom') {
    return [
      'flex min-h-touch flex-col items-center justify-center py-2 font-medium transition-colors',
      isActive ? 'text-primary' : 'text-on-surface-muted',
    ].join(' ')
  }

  if (variant === 'sidebar') {
    return [
      'inline-flex min-h-touch w-full items-center gap-tight whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors',
      isActive ? 'text-accent-400' : 'text-brand-200 hover:text-on-primary',
    ].join(' ')
  }

  // menu
  return [
    'inline-flex min-h-touch w-full items-center gap-tight whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors',
    isActive ? 'text-primary bg-surface-muted' : 'text-on-surface hover:bg-surface-muted',
  ].join(' ')
}
