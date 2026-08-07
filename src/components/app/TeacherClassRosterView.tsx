'use client'

/**
 * Chamada da turma, todos os dias numa página só — turma vista pelo
 * professor.
 *
 * =============================================================================
 * POR QUE UMA LISTA SÓ, NÃO UMA SEÇÃO POR DIA
 * =============================================================================
 *
 * A primeira versão empilhava uma seção por dia de treino, cada uma com a
 * lista inteira de alunos daquele dia. Numa turma grande, com vários dias,
 * isso produz rolagem longa e repete o mesmo aluno várias vezes na tela —
 * Maria, matriculada terça e quinta, aparecia duas vezes.
 *
 * Aqui cada aluno aparece **uma única vez**, com um selo por dia em que ele
 * treina naquela turma. Quem quer só a chamada de um dia usa o filtro — que
 * não é uma segunda tela, é a mesma lista restrita.
 *
 * ⚠️ Recebe `TeacherRosterStudent`, que carrega só identificador, nome e
 * dias. Nenhum dado financeiro, nenhum dado pessoal — o mesmo contrato
 * mínimo do módulo restrito do professor (INV-06), montado em `page.tsx` a
 * partir de `TeacherStudentView`.
 */

import { useMemo, useState } from 'react'
import type { Weekday } from '@prisma/client'

import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { WEEKDAY_LABEL, WEEKDAY_SHORT, sortWeekdays } from '@/lib/weekday-labels'
import type { TeacherClassWithDaysView } from '@/lib/db/teacher'
import type { TeacherRosterStudent } from '@/lib/domain/teacher-roster'

interface TeacherClassRosterViewProps {
  readonly classDetail: TeacherClassWithDaysView
  readonly students: readonly TeacherRosterStudent[]
}

export function TeacherClassRosterView({ classDetail, students }: TeacherClassRosterViewProps) {
  const days = sortWeekdays(classDetail.days)
  const [filter, setFilter] = useState<Weekday | 'ALL'>('ALL')

  const visible = useMemo(
    () => (filter === 'ALL' ? students : students.filter((student) => student.days.includes(filter))),
    [students, filter],
  )

  return (
    <div
      className="mx-auto flex w-full max-w-[40rem] flex-col gap-5"
      data-testid="teacher-class-roster-page"
    >
      <PageHeader
        data-testid="teacher-class-roster"
        title={classDetail.name}
        back={{ href: '/', label: 'Voltar' }}
        meta={<p className="text-on-surface-muted">{classDetail.schedule}</p>}
      />

      {/*
        Filtro por dia único — não substitui o selo em cada aluno, complementa
        para quando o professor quer só a chamada de hoje ou de outro dia
        específico, sem rolar a lista inteira procurando.
      */}
      <div
        className="flex flex-wrap gap-tight"
        role="radiogroup"
        aria-label="Filtrar por dia"
        data-testid="teacher-class-roster-filter"
      >
        <FilterChip
          label="Todos"
          active={filter === 'ALL'}
          onClick={() => setFilter('ALL')}
          testId="teacher-class-roster-filter-all"
        />
        {days.map((day) => (
          <FilterChip
            key={day}
            label={WEEKDAY_SHORT[day]}
            active={filter === day}
            onClick={() => setFilter(day)}
            testId={`teacher-class-roster-filter-${day.toLowerCase()}`}
          />
        ))}
      </div>

      <p className="text-sm font-medium text-on-surface-muted" data-testid="teacher-class-roster-count">
        {visible.length} {visible.length === 1 ? 'aluno' : 'alunos'}
        {filter !== 'ALL' && ` · ${WEEKDAY_LABEL[filter]}`}
      </p>

      {visible.length === 0 ? (
        <EmptyState
          title={filter === 'ALL' ? 'Nenhum aluno nesta turma' : 'Nenhum aluno neste dia'}
          description="Alunos matriculados nos dias desta turma aparecem aqui."
          data-testid="teacher-class-roster-empty"
        />
      ) : (
        <ol className="flex flex-col gap-tight" data-testid="teacher-class-roster-items">
          {visible.map((student, index) => (
            <li
              key={student.id}
              className="flex min-h-touch items-center gap-snug rounded-card border border-border bg-surface px-4 py-3 shadow-raised"
              data-testid={`teacher-class-roster-student-${student.id}`}
            >
              <span className="w-6 shrink-0 text-sm tabular-nums text-on-surface-muted">
                {index + 1}
              </span>
              <span className="flex-1 text-body font-medium text-on-surface">{student.name}</span>

              {/* Selo por dia — é o que substitui a seção repetida por dia. */}
              <span className="flex shrink-0 gap-1">
                {sortWeekdays(student.days).map((day) => (
                  <span
                    key={day}
                    className={[
                      'rounded-control px-1.5 py-0.5 text-caption font-medium',
                      day === filter
                        ? 'bg-accent text-on-accent'
                        : 'bg-surface-muted text-on-surface-muted',
                    ].join(' ')}
                    data-testid={`teacher-class-roster-student-${student.id}-day-${day.toLowerCase()}`}
                  >
                    {WEEKDAY_SHORT[day]}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

interface FilterChipProps {
  readonly label: string
  readonly active: boolean
  readonly onClick: () => void
  readonly testId: string
}

function FilterChip({ label, active, onClick, testId }: FilterChipProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      data-testid={testId}
      className={[
        'flex min-h-touch items-center rounded-full border px-4 text-sm font-medium',
        active
          ? 'border-accent bg-accent text-on-accent'
          : 'border-border-strong bg-surface text-on-surface hover:bg-surface-muted',
      ].join(' ')}
    >
      {label}
    </button>
  )
}
