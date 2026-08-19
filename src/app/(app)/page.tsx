import { requireUser } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { delinquencyAction, duesTodayAction } from '@/lib/actions/reports'
import { isPreviewingAsTeacher } from '@/lib/actions/view-as'
import { findAllTeacherClasses, findTeacherClassesOnDay } from '@/lib/db/teacher'
import { findTeacherIdInBranch } from '@/lib/db/users'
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

  // Pré-visualização do dono (US-19) — ver `lib/actions/view-as.ts`. Só
  // decide QUAL PAINEL renderizar; a autorização segue vindo de `user.role`.
  const previewingAsTeacher = user.role === 'OWNER' && (await isPreviewingAsTeacher())

  if (user.role === 'OWNER' && !previewingAsTeacher) {
    // INV-05: "hoje" é resolvido no fuso da escola, não no do servidor —
    // senão um vencimento de hoje some da lista à noite, quando o dia UTC já
    // virou amanhã mas ainda é hoje em Brasília.
    const today = todayInSchoolTimezone()

    // U4 — os vencimentos do dia passam a ser a primeira coisa da tela.
    // Atrasados reaproveita a mesma consulta de inadimplência de Relatórios
    // (US-18) — o que já venceu antes de hoje e segue sem pagamento.
    const [dues, overdue] = await Promise.all([
      duesTodayAction(today),
      delinquencyAction(today),
    ])

    return (
      <div className="flex flex-col gap-loose">
        <h1 className="sr-only">Início</h1>
        <FlashBanner />
        <OwnerPanel
          dues={dues.ok ? dues.data : []}
          referenceMonth={toMonthInput(today)}
          overdue={overdue.ok ? overdue.data : []}
        />
      </div>
    )
  }

  // INV-05: o dia é resolvido no fuso da escola, não no do servidor.
  // Sem isso, o professor às 22h de terça veria a lista de quarta.
  const today = weekdayOf(new Date())

  // O dono pré-visualizando não é professor de turma alguma — buscar pelo
  // próprio id sempre voltaria vazio. A prévia usa um professor de verdade
  // da filial ativa, só para preencher a tela; se não houver nenhum, o
  // painel aparece vazio normalmente (mesmo caso de um professor sem turma).
  const teacherId = previewingAsTeacher
    ? ((await findTeacherIdInBranch(scope.active)) ?? user.id)
    : user.id

  const [classes, allClasses] = await Promise.all([
    findTeacherClassesOnDay(teacherId, scope.active, today),
    findAllTeacherClasses(teacherId, scope.active),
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
