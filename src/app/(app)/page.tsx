import { requireUser } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { duesTodayAction } from '@/lib/actions/reports'
import { findTeacherClassesOnDay } from '@/lib/db/teacher'
import { weekdayOf } from '@/lib/domain/calendar'
import { WEEKDAY_LABEL, weekdayToSlug } from '@/lib/weekday-labels'
import { OwnerPanel } from '@/components/app/OwnerPanel'
import { TeacherPanel } from '@/components/app/TeacherPanel'

/**
 * Tela inicial — US-19, RF-48, decisão Q16=C.
 *
 * O conteúdo varia por papel: o dono vê vencimentos e atalhos; o professor vê
 * suas turmas do dia.
 *
 * ⚠️ Dado financeiro nunca é servido de cache (PD-01). Ver saldo desatualizado
 * reproduziria a sensação da planilha não confiável — que é justamente o
 * problema que o sistema veio resolver.
 */

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const chosenBranch = await readActiveBranchCookie()
  const { user, scope } = await requireUser(chosenBranch)

  if (user.role === 'OWNER') {
    const today = new Date()

    // U4 — os vencimentos do dia passam a ser a primeira coisa da tela.
    const dues = await duesTodayAction(today)

    return (
      <>
        <h1 className="sr-only">Início</h1>
        <OwnerPanel
          dues={dues.ok ? dues.data : []}
          referenceMonth={toMonthInput(today)}
        />
      </>
    )
  }

  // INV-05: o dia é resolvido no fuso da escola, não no do servidor.
  // Sem isso, o professor às 22h de terça veria a lista de quarta.
  const today = weekdayOf(new Date())

  const classes = await findTeacherClassesOnDay(user.id, scope.active, today)

  return (
    <>
      <h1 className="sr-only">Início</h1>
      <TeacherPanel
        classes={classes}
        weekdayLabel={WEEKDAY_LABEL[today]}
        weekdaySlug={weekdayToSlug(today)}
      />
    </>
  )
}

/** `Date` → `"2026-03"`, formato que o mês de referência usa nas ações. */
function toMonthInput(value: Date): string {
  const year = String(value.getUTCFullYear()).padStart(4, '0')
  const month = String(value.getUTCMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}
