import { Skeleton, SkeletonRow, SkeletonScreen } from '@/components/ui/Skeleton'

/** Esqueleto de turmas — mesma forma de lista, com menos linhas. */

export default function ClassesLoading() {
  return (
    <SkeletonScreen label="Carregando turmas" data-testid="classes-loading">
      <div className="flex items-center justify-between gap-snug">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-touch w-32" />
      </div>

      <div className="flex flex-col gap-tight">
        {Array.from({ length: 3 }, (_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </SkeletonScreen>
  )
}
