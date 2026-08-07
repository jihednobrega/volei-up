import { Skeleton, SkeletonRow, SkeletonScreen } from '@/components/ui/Skeleton'

/**
 * Esqueleto genérico da área autenticada.
 *
 * Vale para qualquer rota interna que não declare o seu. As rotas com forma
 * bem diferente de uma lista — relatórios, por exemplo — trazem `loading.tsx`
 * próprio, porque um esqueleto com a silhueta errada informa mal.
 */

export default function AppLoading() {
  return (
    <SkeletonScreen label="Carregando" data-testid="app-loading">
      <div className="flex items-center justify-between gap-snug">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-touch w-32" />
      </div>

      <div className="flex flex-col gap-tight">
        {Array.from({ length: 5 }, (_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </SkeletonScreen>
  )
}
