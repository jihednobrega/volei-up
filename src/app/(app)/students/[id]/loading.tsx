import { Skeleton, SkeletonRow, SkeletonScreen } from '@/components/ui/Skeleton'

/**
 * Esqueleto da ficha do aluno.
 *
 * A tela em que o dono responde à família sobre uma cobrança — precisa
 * parecer familiar mesmo antes de os dados chegarem: cabeçalho com nome,
 * depois os meses em linha, como a tela real entrega.
 */

export default function StudentProfileLoading() {
  return (
    <SkeletonScreen label="Carregando ficha do aluno" data-testid="student-profile-loading">
      <div className="flex flex-col gap-hair">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-48" />
      </div>

      <div className="flex flex-col gap-tight">
        {Array.from({ length: 5 }, (_, i) => (
          <SkeletonRow key={i} />
        ))}
      </div>
    </SkeletonScreen>
  )
}
