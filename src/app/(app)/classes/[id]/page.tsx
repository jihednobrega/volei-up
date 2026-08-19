import { notFound } from 'next/navigation'
import type { Weekday } from '@prisma/client'

import { requireUser } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { isPreviewingAsTeacher } from '@/lib/actions/view-as'
import { findClassById } from '@/lib/db/classes'
import { findEnrollmentsOfClass } from '@/lib/db/enrollments'
import {
  findStudentsInClassOnDay,
  findTeacherClassById,
  type TeacherStudentView,
} from '@/lib/db/teacher'
import { findTeacherIdInBranch } from '@/lib/db/users'
import { mergeRosterByDay } from '@/lib/domain/teacher-roster'
import { ClassDetailView } from '@/components/app/ClassDetailView'
import { TeacherClassRosterView } from '@/components/app/TeacherClassRosterView'

/**
 * Detalhe da turma — US-08, US-10, US-12, US-13, US-19.
 *
 * ⚠️ Mesma rota, conteúdo diferente por papel — não a mesma tela com algo
 * escondido.
 *
 *   OWNER    vê preço, matrícula e valor (`ClassDetailView`).
 *   TEACHER  vê só o nome da turma e uma lista única de alunos, cada um com
 *            o selo dos dias em que treina, mais um filtro por dia único
 *            (`TeacherClassRosterView`) — sem seção repetida por dia, que
 *            numa turma grande vira rolagem longa e mostra o mesmo aluno
 *            várias vezes. `findTeacherClassById` e `findStudentsInClassOnDay`
 *            vêm do módulo restrito (INV-06), que nunca busca o dado
 *            financeiro. Não há filtro a esconder depois: o campo protegido
 *            nunca sai do banco.
 *
 * `findClassById` e `findTeacherClassById` filtram por escopo, então uma
 * turma fora do alcance devolve `null` e vira 404 — a mesma resposta de uma
 * turma inexistente, sem revelar que ela existe em outro lugar (RN-103,
 * RN-97).
 */

export const dynamic = 'force-dynamic'

interface PageProps {
  readonly params: Promise<{ id: string }>
}

export default async function ClassDetailPage({ params }: PageProps) {
  const { id } = await params

  const branch = await readActiveBranchCookie()
  const { user, scope } = await requireUser(branch)

  // Pré-visualização do dono (US-19) — decide QUAL TELA renderizar aqui do
  // mesmo jeito que a home decide entre `OwnerPanel` e `TeacherPanel`. Sem
  // isto, o dono pré-visualizando caía sempre no ramo de baixo (seu papel
  // real é OWNER) e via preço e matrícula — o oposto do que a prévia existe
  // para mostrar.
  const previewingAsTeacher = user.role === 'OWNER' && (await isPreviewingAsTeacher())

  if (user.role === 'TEACHER' || previewingAsTeacher) {
    // O dono pré-visualizando não é professor de turma alguma — ver o mesmo
    // raciocínio em `app/page.tsx`.
    const teacherId = previewingAsTeacher
      ? ((await findTeacherIdInBranch(scope.active)) ?? user.id)
      : user.id

    const classDetail = await findTeacherClassById(teacherId, scope.active, id)
    if (classDetail === null) notFound()

    // Um `findMany` por dia de treino, em paralelo — a turma tem poucos dias
    // (no máximo sete), então isto continua sendo uma única tela rápida, não
    // um N+1 por aluno.
    const reference = new Date()
    const rosters = await Promise.all(
      classDetail.days.map(
        async (day): Promise<readonly [Weekday, readonly TeacherStudentView[]]> => [
          day,
          await findStudentsInClassOnDay(teacherId, scope.active, id, day, reference),
        ],
      ),
    )

    const students = mergeRosterByDay(rosters)

    return <TeacherClassRosterView classDetail={classDetail} students={students} />
  }

  const classDetail = await findClassById(scope, id)
  if (classDetail === null) notFound()

  const enrollments = await findEnrollmentsOfClass(scope, id)

  return <ClassDetailView classDetail={classDetail} enrollments={enrollments} />
}
