import { Skeleton, SkeletonScreen } from '@/components/ui/Skeleton'

/**
 * Esqueleto próprio de relatórios.
 *
 * A rota tem cinco seções e nenhuma lista de ações — o esqueleto genérico, com
 * silhueta de linhas com botões, prometeria a tela errada.
 *
 * O bloco de resultado aparece maior porque é o que de fato vem: o resultado
 * do mês é o único número em escala de placar da tela.
 */

export default function ReportsLoading() {
  return (
    <SkeletonScreen label="Carregando relatórios" data-testid="reports-loading">
      <div className="flex flex-col gap-hair">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-5 w-32" />
      </div>

      {/* Resultado — o bloco com o número grande */}
      <div className="flex flex-col gap-tight">
        <Skeleton className="h-6 w-28" />
        <div className="flex flex-col gap-snug rounded-card border border-border bg-surface p-4 shadow-raised">
          <div className="flex justify-between">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-5 w-20" />
          </div>
          <div className="flex justify-between">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-24" />
          </div>
          <div className="mt-base flex items-end justify-between border-t border-border-strong pt-base">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-10 w-44" />
          </div>
        </div>
      </div>

      {/* Demais seções */}
      {Array.from({ length: 3 }, (_, section) => (
        <div key={section} className="flex flex-col gap-tight">
          <Skeleton className="h-6 w-40" />
          {Array.from({ length: 3 }, (_, row) => (
            <div
              key={row}
              className="flex justify-between rounded-card border border-border bg-surface p-4 shadow-raised"
            >
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-5 w-20" />
            </div>
          ))}
        </div>
      ))}
    </SkeletonScreen>
  )
}
