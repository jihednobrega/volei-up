/**
 * =============================================================================
 * ESQUELETO DE CARREGAMENTO
 * =============================================================================
 *
 * ⚠️ Esqueleto com a FORMA do conteúdo esperado, não um indicador giratório.
 *
 * As doze rotas internas são `force-dynamic` e consultam o banco a cada
 * acesso. `/students` chega a fazer uma consulta por turma. Até agora não
 * havia sinal nenhum durante a espera: quem tocava em "Alunos" via a tela
 * anterior congelada e, sem retorno, tocava de novo.
 *
 * A forma importa mais que a presença. Um giro genérico diz "espere"; um
 * esqueleto com a silhueta de sete linhas de lista diz "é a lista de alunos, e
 * ela vem já" — a espera passa a ser previsível em vez de indefinida.
 *
 * O pulso é desligado automaticamente por `prefers-reduced-motion`, tratado
 * globalmente no `globals.css`.
 *
 * `aria-hidden`: o esqueleto é ruído para leitor de tela. Quem anuncia a
 * espera é o `role="status"` do contêiner, uma vez, com texto de verdade.
 * =============================================================================
 */

interface SkeletonProps {
  readonly className?: string | undefined
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden
      className={['animate-pulse rounded-control bg-neutral-50', className ?? ''].join(' ')}
    />
  )
}

/** Linha de lista: a silhueta de um card com título, apoio e ações. */
export function SkeletonRow() {
  return (
    <div className="flex flex-col gap-snug rounded-card border border-border bg-surface p-4 shadow-raised md:flex-row md:items-center md:justify-between md:gap-base md:py-2">
      <div className="flex flex-col gap-hair md:flex-1 md:flex-row md:items-baseline md:gap-snug">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-16" />
      </div>
      {/* Três blocos porque as linhas reais têm três ações — em alunos são
          Matricular, Editar e Inativar. Um esqueleto com duas prometeria uma
          largura que o conteúdo não tem, e a lista saltaria ao chegar. */}
      <div className="flex gap-tight md:shrink-0">
        <Skeleton className="h-touch w-24" />
        <Skeleton className="h-touch w-20" />
        <Skeleton className="h-touch w-20" />
      </div>
    </div>
  )
}

/**
 * Contêiner do esqueleto.
 *
 * Anuncia a espera **uma vez**, em texto, para quem usa leitor de tela — em
 * vez de deixar a pessoa diante de um silêncio que não distingue "carregando"
 * de "quebrou".
 */
export function SkeletonScreen({
  label,
  children,
  'data-testid': testId,
}: {
  readonly label: string
  readonly children: React.ReactNode
  readonly 'data-testid': string
}) {
  return (
    <div className="flex flex-col gap-loose" role="status" aria-live="polite" data-testid={testId}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}
