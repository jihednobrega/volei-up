import { Skeleton, SkeletonRow, SkeletonScreen } from '@/components/ui/Skeleton'

/**
 * Esqueleto próprio de despesas.
 *
 * O resumo do período vem antes da lista e é a pergunta da tela — "o mês
 * fechou positivo?". O esqueleto o reserva no topo para que a resposta não
 * chegue empurrando o resto.
 */

export default function ExpensesLoading() {
  return (
    <SkeletonScreen label="Carregando despesas" data-testid="expenses-loading">
      <div className="flex items-center justify-between gap-snug">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-touch w-36" />
      </div>

      <div className="flex flex-col gap-snug rounded-card border border-border bg-surface p-4 shadow-raised">
        <Skeleton className="h-5 w-32" />
        <div className="flex justify-between">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-5 w-24" />
        </div>
        <div className="flex justify-between">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-5 w-24" />
        </div>
        <div className="mt-base flex items-end justify-between border-t border-border-strong pt-base">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-7 w-32" />
        </div>
      </div>

      <div className="flex flex-col gap-tight">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </SkeletonScreen>
  )
}
