import { Skeleton, SkeletonRow, SkeletonScreen } from '@/components/ui/Skeleton'

/**
 * Esqueleto próprio de alunos.
 *
 * Esta é a rota mais lenta do sistema: `page.tsx` resolve as turmas de cada
 * aluno numa consulta por turma. É também a que mais se abre no dia a dia —
 * e era onde a ausência de sinal doía mais.
 *
 * Inclui a busca e o filtro de inativos porque eles vêm antes da lista; omiti-los
 * faria o conteúdo real empurrar tudo para baixo ao chegar.
 */

export default function StudentsLoading() {
  return (
    <SkeletonScreen label="Carregando alunos" data-testid="students-loading">
      <div className="flex items-center justify-between gap-snug">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-touch w-32" />
      </div>

      <div className="flex flex-col gap-tight">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-touch w-full" />
        <Skeleton className="h-touch w-52" />
      </div>

      <div className="flex flex-col gap-tight">
        {Array.from({ length: 7 }, (_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </SkeletonScreen>
  )
}
