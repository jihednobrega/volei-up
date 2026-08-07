import { requireUser } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { duesTodayAction } from '@/lib/actions/reports'
import { findAllTeacherClasses, findTeacherClassesOnDay } from '@/lib/db/teacher'
import { todayInSchoolTimezone, weekdayOf } from '@/lib/domain/calendar'
import { WEEKDAY_LABEL, weekdayToSlug } from '@/lib/weekday-labels'
import { OwnerPanel } from '@/components/app/OwnerPanel'
import { FlashBanner } from '@/components/app/FlashBanner'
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
    // INV-05: "hoje" é resolvido no fuso da escola, não no do servidor —
    // senão um vencimento de hoje some da lista à noite, quando o dia UTC já
    // virou amanhã mas ainda é hoje em Brasília.
    const today = todayInSchoolTimezone()

    // U4 — os vencimentos do dia passam a ser a primeira coisa da tela.
    const dues = await duesTodayAction(today)

    return (
      <div className="flex flex-col gap-loose">
        <h1 className="sr-only">Início</h1>
        <FlashBanner />
        <OwnerPanel
          dues={dues.ok ? dues.data : []}
          referenceMonth={toMonthInput(today)}
        />
      </div>
    )
  }

  // INV-05: o dia é resolvido no fuso da escola, não no do servidor.
  // Sem isso, o professor às 22h de terça veria a lista de quarta.
  const today = weekdayOf(new Date())

  const [classes, allClasses] = await Promise.all([
    findTeacherClassesOnDay(user.id, scope.active, today),
    findAllTeacherClasses(user.id, scope.active),
  ])

  return (
    <div className="flex flex-col gap-loose">
      <h1 className="sr-only">Início</h1>
      <FlashBanner />
      <TeacherPanel
        classes={classes}
        allClasses={allClasses}
        weekdayLabel={WEEKDAY_LABEL[today]}
        weekdaySlug={weekdayToSlug(today)}
      />
    </div>
  )
}

/** `Date` → `"2026-03"`, formato que o mês de referência usa nas ações. */
function toMonthInput(value: Date): string {
  const year = String(value.getUTCFullYear()).padStart(4, '0')
  const month = String(value.getUTCMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}
