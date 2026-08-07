import Link from 'next/link'
import { EmptyState } from '@/components/ui/EmptyState'
import type { TeacherClassView, TeacherClassWithDaysView } from '@/lib/db/teacher'
import { formatWeekdayList } from '@/lib/weekday-labels'

/**
 * Painel do professor — US-19, US-13.
 *
 * ⚠️ Recebe **apenas** `TeacherClassView`, que carrega identificador, nome e
 * horário. Nenhum dado financeiro, nenhum dado pessoal de aluno.
 *
 * O tipo vem do módulo restrito `lib/db/teacher/`, e a projeção é fixada lá.
 * Este componente não teria como exibir um telefone nem que quisesse — o
 * dado não chega até ele.
 *
 * Na U1 a lista vem sempre vazia, porque turmas só existem na U2.
 */

interface TeacherPanelProps {
  readonly classes: readonly TeacherClassView[]
  /** Toda turma ativa do professor, para a lista "todas as turmas". */
  readonly allClasses: readonly TeacherClassWithDaysView[]
  readonly weekdayLabel: string
  /** Trecho de rota do dia corrente, para levar direto à lista da aula. */
  readonly weekdaySlug: string
}

export function TeacherPanel({ classes, allClasses, weekdayLabel, weekdaySlug }: TeacherPanelProps) {
  return (
    <div className="flex flex-col gap-loose" data-testid="teacher-panel">
      <div className="flex flex-col gap-loose">
        <div>
          <h2 className="text-section font-bold text-on-surface">Suas turmas de hoje</h2>
          <p className="text-sm text-on-surface-muted">{weekdayLabel}</p>
        </div>

        {classes.length === 0 ? (
          <EmptyState
            title="Nenhuma turma hoje"
            description="Quando houver turmas cadastradas para você, elas aparecem aqui no dia da aula."
            data-testid="teacher-panel-empty"
          />
        ) : (
          <ul className="flex flex-col gap-tight" data-testid="teacher-panel-class-list">
            {classes.map((classItem) => (
              <li key={classItem.id}>
                {/*
                  Leva direto à lista DAQUELE DIA, não à turma.
                  É o que fecha a meta de três toques do RNF-29: a tela inicial
                  já sabe que dia é hoje, então o professor não precisa
                  escolher.
                */}
                <Link
                  href={`/classes/${classItem.id}/${weekdaySlug}`}
                  className="flex min-h-touch items-center justify-between rounded-card border border-border bg-surface px-4 py-3 shadow-raised hover:bg-surface-muted"
                  data-testid={`teacher-panel-class-${classItem.id}`}
                >
                  <span className="text-body font-medium text-on-surface">{classItem.name}</span>
                  <span className="text-sm text-on-surface-muted">{classItem.schedule}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/*
        Segunda lista, abaixo da de hoje — não substitui o fluxo de três
        toques do RNF-29, complementa para quem quer ver o conjunto inteiro
        das turmas em que dá aula.
      */}
      <div className="flex flex-col gap-loose">
        <h2 className="text-section font-bold text-on-surface">Todas as suas turmas</h2>

        {allClasses.length === 0 ? (
          <EmptyState
            title="Nenhuma turma sua ainda"
            description="Quando uma turma for atribuída a você, ela aparece aqui."
            data-testid="teacher-panel-all-empty"
          />
        ) : (
          <ul className="flex flex-col gap-tight" data-testid="teacher-panel-all-class-list">
            {allClasses.map((classItem) => (
              <li key={classItem.id}>
                {/*
                  Leva à turma, não a um dia — é lá que o professor escolhe
                  o dia (US-19). O card inteiro é o alvo do toque; nenhum
                  atalho por dia aqui, para não duplicar aquela escolha.
                */}
                <Link
                  href={`/classes/${classItem.id}`}
                  className="flex flex-col gap-hair rounded-card border border-border bg-surface px-4 py-3 shadow-raised hover:bg-surface-muted"
                  data-testid={`teacher-panel-all-class-${classItem.id}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-body font-medium text-on-surface">{classItem.name}</span>
                    <span className="text-sm text-on-surface-muted">{classItem.schedule}</span>
                  </div>
                  <span className="text-sm text-on-surface-muted">
                    {formatWeekdayList(classItem.days)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
