import Link from 'next/link'
import { EmptyState } from '@/components/ui/EmptyState'
import type { TeacherClassView } from '@/lib/db/teacher'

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
  readonly weekdayLabel: string
  /** Trecho de rota do dia corrente, para levar direto à lista da aula. */
  readonly weekdaySlug: string
}

export function TeacherPanel({ classes, weekdayLabel, weekdaySlug }: TeacherPanelProps) {
  return (
    <div className="flex flex-col gap-3" data-testid="teacher-panel">
      <h2 className="text-lg font-semibold text-on-surface">Suas turmas de hoje</h2>
      <p className="text-sm text-on-surface-muted">{weekdayLabel}</p>

      {classes.length === 0 ? (
        <EmptyState
          title="Nenhuma turma hoje"
          description="Quando houver turmas cadastradas para você, elas aparecem aqui no dia da aula."
          data-testid="teacher-panel-empty"
        />
      ) : (
        <ul className="flex flex-col gap-2" data-testid="teacher-panel-class-list">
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
                className="flex min-h-touch items-center justify-between rounded-xl border border-border px-4 py-3 hover:bg-brand-50"
                data-testid={`teacher-panel-class-${classItem.id}`}
              >
                <span className="text-lg font-medium text-on-surface">{classItem.name}</span>
                <span className="text-sm text-on-surface-muted">{classItem.schedule}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
