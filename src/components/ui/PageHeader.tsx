import Link from 'next/link'
import type { ReactNode } from 'react'

/**
 * =============================================================================
 * CABEÇALHO DE TELA
 * =============================================================================
 *
 * Substitui nove reimplementações em **dois formatos** que existiam em
 * paralelo sem regra declarada:
 *
 *   • "título + ação"      — listas: Alunos, Turmas, Acessos, Unidades, Despesas
 *   • "voltar + título"    — detalhe: turma, ficha do aluno, chamada, cobrança
 *
 * Os dois convivem aqui porque ambos são legítimos — o que não era legítimo é
 * cada tela decidir sozinha o tamanho do h1 e o estilo do link de voltar.
 *
 * É onde a nova hierarquia tipográfica aparece: o título de tela é o único
 * elemento em `text-title`, e é ele que dá a âncora visual que faltava quando
 * h1 e h2 diferiam por dois pixels.
 */

interface PageHeaderProps {
  readonly title: ReactNode
  readonly back?: { readonly href: string; readonly label: string } | undefined
  readonly action?: ReactNode
  readonly meta?: ReactNode
  readonly 'data-testid'?: string
}

export function PageHeader({ title, back, action, meta, 'data-testid': testId }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-hair" data-testid={testId}>
      {back !== undefined && (
        <Link
          href={back.href}
          className="self-start text-sm text-on-surface-muted underline"
          data-testid={testId !== undefined ? `${testId}-back-link` : undefined}
        >
          {back.label}
        </Link>
      )}

      <div className="flex items-center justify-between gap-snug">
        <h1 className="text-title font-bold text-on-surface">{title}</h1>
        {action}
      </div>

      {meta}
    </header>
  )
}
