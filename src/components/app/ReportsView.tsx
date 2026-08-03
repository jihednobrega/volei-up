import Link from 'next/link'

import { EmptyState } from '@/components/ui/EmptyState'
import { formatBRL } from '@/lib/domain/money'
import type { ClassRevenue, DelinquentEntry, ExemptStudent } from '@/lib/actions/reports'
import type { PeriodComparison } from '@/lib/domain/reporting'

/**
 * =============================================================================
 * RELATÓRIOS — US-17, US-18
 * =============================================================================
 *
 * O critério de conclusão da U4 é responder *"quanto a turma X gerou este
 * mês?"* em **menos de um minuto**.
 *
 * Por isso o mês corrente já vem selecionado e todas as turmas aparecem
 * listadas: a resposta está na tela **sem nenhum toque além de abrir**. Os
 * recortes ficam no fim, para quem precisar.
 *
 * Componente de servidor: não há interação, só leitura. Nada aqui precisa de
 * estado no navegador.
 * =============================================================================
 */

interface ReportsViewProps {
  readonly monthLabel: string
  readonly income: number
  readonly spent: number
  readonly result: number
  readonly backdated: number
  readonly byClass: readonly ClassRevenue[]
  readonly delinquency: readonly DelinquentEntry[]
  readonly exempt: { readonly total: number; readonly students: readonly ExemptStudent[] }
  readonly comparison: PeriodComparison | null
  readonly previousLabel: string
}

const MONTH_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function ReportsView({
  monthLabel,
  income,
  spent,
  result,
  backdated,
  byClass,
  delinquency,
  exempt,
  comparison,
  previousLabel,
}: ReportsViewProps) {
  return (
    <div className="flex flex-col gap-6" data-testid="reports-view">
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold text-on-surface">Relatórios</h1>
        <p className="text-on-surface-muted">{monthLabel}</p>
      </header>

      {/* ---- 1. Resultado ---- */}
      <section className="flex flex-col gap-2" aria-labelledby="result-heading">
        <h2 id="result-heading" className="text-lg font-semibold text-on-surface">
          Resultado
        </h2>

        <dl className="flex flex-col gap-1 rounded-xl border border-border p-4">
          <Row label="Recebido" value={income} testId="reports-income" />

          {/*
            A linha de retroativos só aparece quando há valor (RN-158).
            Uma linha zerada permanente treinaria o dono a ignorá-la.
          */}
          {backdated > 0 && (
            <Row
              label="Acertos de períodos anteriores"
              value={backdated}
              testId="reports-backdated"
              muted
            />
          )}

          <Row label="Gasto" value={spent} testId="reports-spent" />

          <div className="flex items-center justify-between border-t border-border pt-1">
            <dt className="font-medium text-on-surface">Resultado</dt>
            <dd
              className={[
                'font-semibold tabular-nums',
                result < 0 ? 'text-danger' : 'text-success',
              ].join(' ')}
              data-testid="reports-result"
            >
              {formatBRL(result)}
            </dd>
          </div>
        </dl>
      </section>

      {/* ---- 2. Receita por turma ---- */}
      <section className="flex flex-col gap-2" aria-labelledby="classes-heading">
        <h2 id="classes-heading" className="text-lg font-semibold text-on-surface">
          Receita por turma
        </h2>

        {byClass.length === 0 ? (
          <EmptyState
            title="Nenhuma turma cadastrada"
            description="A receita por turma aparece assim que houver turmas."
            data-testid="reports-classes-empty"
          />
        ) : (
          <ul className="flex flex-col gap-1" data-testid="reports-by-class">
            {byClass.map((item) => (
              <li
                key={item.classId}
                className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
                data-testid={`reports-class-${item.classId}`}
              >
                <span className="text-on-surface">{item.className}</span>
                {/*
                  Turma sem receita aparece com zero, não some. Sumir faria o
                  dono achar que a turma deixou de existir; zero é informação —
                  ninguém pagou.
                */}
                <span className="font-medium tabular-nums text-on-surface">
                  {formatBRL(item.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ---- 3. Inadimplência ---- */}
      <section className="flex flex-col gap-2" aria-labelledby="delinquency-heading">
        <h2 id="delinquency-heading" className="text-lg font-semibold text-on-surface">
          Inadimplência
        </h2>

        {delinquency.length === 0 ? (
          <EmptyState
            title="Ninguém devendo"
            description="Todas as mensalidades vencidas estão quitadas."
            data-testid="reports-delinquency-empty"
          />
        ) : (
          <ul className="flex flex-col gap-2" data-testid="reports-delinquency">
            {delinquency.map((entry) => (
              <li
                key={entry.enrollmentId}
                className="flex flex-col gap-1 rounded-lg border border-border px-4 py-3"
                data-testid={`reports-delinquent-${entry.enrollmentId}`}
              >
                <div className="flex items-center justify-between gap-3">
                  <Link
                    href={`/students/${entry.studentId}`}
                    className="font-medium text-on-surface underline"
                  >
                    {entry.studentName}
                  </Link>
                  <span className="text-sm text-on-surface-muted">{entry.className}</span>
                </div>

                {entry.pending.map((month) => (
                  <div
                    key={month.month.toISOString()}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-on-surface-muted">
                      {capitalize(MONTH_FORMATTER.format(month.month))}
                    </span>
                    {/*
                      O valor que falta, não a palavra "pendente" — mesma
                      decisão da ficha do aluno na U3.
                    */}
                    <span className="font-medium tabular-nums text-warning">
                      Faltam {formatBRL(month.remaining)}
                    </span>
                  </div>
                ))}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ---- 4. Isentos ---- */}
      <section className="flex flex-col gap-2" aria-labelledby="exempt-heading">
        <h2 id="exempt-heading" className="text-lg font-semibold text-on-surface">
          Isentos
        </h2>

        {exempt.total === 0 ? (
          <p className="text-on-surface-muted" data-testid="reports-exempt-empty">
            Nenhum aluno isento neste mês.
          </p>
        ) : (
          <div className="rounded-lg border border-border px-4 py-3" data-testid="reports-exempt">
            <p className="text-on-surface">
              {exempt.total} {exempt.total === 1 ? 'aluno isento' : 'alunos isentos'}
            </p>
            <p className="text-sm text-on-surface-muted">
              {exempt.students.map((student) => student.studentName).join(', ')}
            </p>
          </div>
        )}

        {/*
          ⚠️ RN-166 — não há cálculo de "quanto deixou de arrecadar".
          Ele pressupõe que o aluno isento pagaria se não fosse isento, o que
          muitas vezes é falso: sem a bolsa, ele não estaria na escola.
        */}
      </section>

      {/* ---- 5. Comparação ---- */}
      <section className="flex flex-col gap-2" aria-labelledby="comparison-heading">
        <h2 id="comparison-heading" className="text-lg font-semibold text-on-surface">
          Comparação
        </h2>

        {comparison === null || isEmptyPeriod(comparison) ? (
          <p className="text-on-surface-muted" data-testid="reports-comparison-empty">
            Ainda não há dados de {previousLabel} para comparar.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2" data-testid="reports-comparison">
            <PeriodColumn
              label={monthLabel}
              figures={comparison.current}
              delta={comparison.resultDelta}
              testId="reports-comparison-current"
            />
            <PeriodColumn
              label={previousLabel}
              figures={comparison.previous}
              testId="reports-comparison-previous"
            />
          </div>
        )}
      </section>
    </div>
  )
}

function Row({
  label,
  value,
  testId,
  muted = false,
}: {
  readonly label: string
  readonly value: number
  readonly testId: string
  readonly muted?: boolean
}) {
  return (
    <div className="flex items-center justify-between">
      <dt className={muted ? 'text-sm text-on-surface-muted' : 'text-on-surface'}>{label}</dt>
      <dd
        className={[
          'tabular-nums',
          muted ? 'text-sm text-on-surface-muted' : 'font-medium text-on-surface',
        ].join(' ')}
        data-testid={testId}
      >
        {formatBRL(value)}
      </dd>
    </div>
  )
}

function PeriodColumn({
  label,
  figures,
  delta,
  testId,
}: {
  readonly label: string
  readonly figures: { readonly income: number; readonly spent: number; readonly result: number }
  readonly delta?: number
  readonly testId: string
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border p-3" data-testid={testId}>
      <p className="text-sm font-medium text-on-surface">{label}</p>
      <p className="text-sm tabular-nums text-on-surface-muted">
        Recebido {formatBRL(figures.income)}
      </p>
      <p className="text-sm tabular-nums text-on-surface-muted">Gasto {formatBRL(figures.spent)}</p>
      <p className="text-sm font-medium tabular-nums text-on-surface">
        {formatBRL(figures.result)}
      </p>

      {delta !== undefined && delta !== 0 && (
        <p
          className={[
            'text-sm font-medium tabular-nums',
            delta < 0 ? 'text-danger' : 'text-success',
          ].join(' ')}
        >
          {delta > 0 ? '+' : ''}
          {formatBRL(delta)}
        </p>
      )}
    </div>
  )
}

/**
 * Período anterior sem movimento algum.
 *
 * ⚠️ Distinção que importa no primeiro mês de uso: **zero afirma que não houve
 * receita; vazio afirma que não havia sistema.** Mostrar três zeros faria o
 * dono comparar com um mês que nunca existiu.
 */
function isEmptyPeriod(comparison: PeriodComparison): boolean {
  return comparison.previous.income === 0 && comparison.previous.spent === 0
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
