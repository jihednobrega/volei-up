import { Skeleton, SkeletonRow, SkeletonScreen } from '@/components/ui/Skeleton'

/**
 * Esqueleto do detalhe da turma.
 *
 * Reflete as três seções reais: cabeçalho, tabela de valores e lista de
 * matriculados — cada uma a silhueta certa, não um bloco genérico.
 */

export default function ClassDetailLoading() {
  return (
    <SkeletonScreen label="Carregando turma" data-testid="class-detail-loading">
      <div className="flex flex-col gap-hair">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-56" />
      </div>

      <div className="flex flex-col gap-hair">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-touch w-full" />
        ))}
      </div>

      <div className="flex flex-col gap-tight">
        {Array.from({ length: 4 }, (_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </SkeletonScreen>
  )
}
