import { requireOwner } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import {
  comparePeriodAction,
  delinquencyAction,
  exemptStudentsAction,
  periodReportAction,
} from '@/lib/actions/reports'
import { ReportsView } from '@/components/app/ReportsView'

/**
 * Relatórios — US-17, US-18.
 *
 * ⚠️ Exclusiva do dono (RN-174). Nenhum dado financeiro alcança o professor.
 *
 * ⚠️ Sem cache (D-09): o dono lança um pagamento e precisa vê-lo refletido
 * aqui. Relatório desatualizado reproduz a sensação da planilha não confiável.
 *
 * O mês corrente vem pré-selecionado — o critério de conclusão é responder
 * "quanto a turma X gerou este mês?" em menos de um minuto, e escolher período
 * antes de ver qualquer número gastaria metade desse tempo.
 */

export const dynamic = 'force-dynamic'

const MONTH_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export default async function ReportsPage() {
  const branch = await readActiveBranchCookie()
  await requireOwner(branch)

  const now = new Date()
  const current = monthRange(now.getUTCFullYear(), now.getUTCMonth())
  const previous = monthRange(now.getUTCFullYear(), now.getUTCMonth() - 1)

  const [report, delinquency, exempt, comparison] = await Promise.all([
    periodReportAction(current.from, current.to),
    delinquencyAction(now),
    exemptStudentsAction(current.from),
    comparePeriodAction(current.from, current.to, previous.from, previous.to),
  ])

  return (
    <ReportsView
      monthLabel={capitalize(MONTH_FORMATTER.format(current.from))}
      previousLabel={capitalize(MONTH_FORMATTER.format(previous.from))}
      income={report.ok ? report.data.income : 0}
      spent={report.ok ? report.data.spent : 0}
      result={report.ok ? report.data.result : 0}
      backdated={report.ok ? report.data.backdated : 0}
      byClass={report.ok ? report.data.byClass : []}
      delinquency={delinquency.ok ? delinquency.data : []}
      exempt={exempt.ok ? exempt.data : { total: 0, students: [] }}
      comparison={comparison.ok ? comparison.data : null}
    />
  )
}

/**
 * Primeiro e último instante de um mês.
 *
 * Dia 0 do mês seguinte é o último deste mês — evita a aritmética de "quantos
 * dias tem fevereiro".
 */
function monthRange(year: number, month: number): { from: Date; to: Date } {
  return {
    from: new Date(Date.UTC(year, month, 1, 0, 0, 0)),
    to: new Date(Date.UTC(year, month + 1, 0, 23, 59, 59)),
  }
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
