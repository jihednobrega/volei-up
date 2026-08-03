import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Weekday } from '@prisma/client'

import { requireUser } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { findStudentsInClassOnDay, teacherOwnsClass } from '@/lib/db/teacher'
import { findClassById } from '@/lib/db/classes'
import { EmptyState } from '@/components/ui/EmptyState'
import { WEEKDAY_LABEL, slugToWeekday } from '@/lib/weekday-labels'

/**
 * =============================================================================
 * LISTA DA AULA DO DIA — US-13
 * =============================================================================
 *
 * A tela mais importante do sistema para o professor, e a razão de o
 * `EnrollmentDay` existir.
 *
 * O cenário que ela resolve:
 *   Joãozinho matriculado só na terça  ->  NÃO aparece na quinta
 *   Maria matriculada terça e quinta   ->  aparece nos dois dias
 *
 * ---------------------------------------------------------------------------
 * A AUSÊNCIA DE RECURSOS É INTENCIONAL
 * ---------------------------------------------------------------------------
 *
 * Sem busca. Sem filtro. Sem ação. Sem ordenação configurável.
 *
 * O professor abre isto **em pé, na quadra, com pressa, antes do treino**.
 * Cada elemento a mais é algo para interpretar naquele momento. A tela
 * responde a uma única pergunta — "quem é da minha aula de hoje" — e nada
 * além disso.
 *
 * Se um dia parecer que falta algo aqui, releia este parágrafo antes de
 * acrescentar.
 * =============================================================================
 */

export const dynamic = 'force-dynamic'

interface PageProps {
  readonly params: Promise<{ id: string; weekday: string }>
}

export default async function AttendanceListPage({ params }: PageProps) {
  const { id: classId, weekday: weekdaySlug } = await params

  const weekday = slugToWeekday(weekdaySlug)
  if (weekday === null) notFound()

  const branch = await readActiveBranchCookie()
  const { user, scope } = await requireUser(branch)

  // O dono também acessa a lista, pela tela da turma. O professor passa pela
  // verificação de propriedade; o dono, pelo escopo de filial.
  if (user.role === 'TEACHER') {
    const owns = await teacherOwnsClass(user.id, scope.active, classId)
    // RN-97: acesso a turma alheia é negado, não devolve lista vazia — que
    // pareceria "turma sem alunos" e confundiria o professor.
    if (!owns) notFound()
  }

  const classDetail = await findClassById(scope, classId)
  if (classDetail === null) notFound()

  const students =
    user.role === 'TEACHER'
      ? await findStudentsInClassOnDay(user.id, scope.active, classId, weekday, new Date())
      : await findStudentsInClassOnDay(
          classDetail.teacherId ?? '',
          scope.active,
          classId,
          weekday,
          new Date(),
        )

  return (
    <div className="flex flex-col gap-5" data-testid="attendance-list-page">
      <header className="flex flex-col gap-1">
        <Link
          href={user.role === 'OWNER' ? `/classes/${classId}` : '/'}
          className="text-sm text-on-surface-muted underline"
          data-testid="attendance-list-back-link"
        >
          Voltar
        </Link>

        <h1 className="text-xl font-semibold text-on-surface">{classDetail.name}</h1>

        <p className="text-on-surface-muted">
          {WEEKDAY_LABEL[weekday as Weekday]} · {classDetail.schedule}
        </p>
      </header>

      {students.length === 0 ? (
        <EmptyState
          title="Nenhum aluno nesta turma hoje"
          description="Alunos matriculados neste dia da semana aparecem aqui."
          data-testid="attendance-list-empty"
        />
      ) : (
        <>
          <p
            className="text-sm font-medium text-on-surface-muted"
            data-testid="attendance-list-count"
          >
            {students.length} {students.length === 1 ? 'aluno' : 'alunos'}
          </p>

          {/*
            Corpo grande e alto contraste: leitura rápida, em pé, sob sol.
            Lista semântica para que o leitor de tela anuncie a contagem.
          */}
          <ol className="flex flex-col gap-2" data-testid="attendance-list-items">
            {students.map((student, index) => (
              <li
                key={student.id}
                className="flex min-h-touch items-center gap-3 rounded-xl border border-border px-4 py-3"
                data-testid={`attendance-list-item-${student.id}`}
              >
                <span className="w-6 shrink-0 text-sm tabular-nums text-on-surface-muted">
                  {index + 1}
                </span>
                <span className="text-lg font-medium text-on-surface">{student.name}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  )
}
