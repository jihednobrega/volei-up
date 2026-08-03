import { notFound } from 'next/navigation'

import { requireOwner } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { findStudentById } from '@/lib/db/students'
import { findEnrollmentsOfStudent } from '@/lib/db/enrollments'
import { findPaymentsByMonth, findPaymentsOfStudent } from '@/lib/db/payments'
import { amountInForce } from '@/lib/domain/enrollment'
import { monthKey, remainingFor, settlementOf, startOfMonth } from '@/lib/domain/payment'
import { StudentProfile, type EnrollmentHistory } from '@/components/app/StudentProfile'

/**
 * Ficha e histórico do aluno — US-06.
 *
 * ⚠️ Exclusiva do dono. O professor não alcança dado financeiro nem pessoal
 * (INV-06, RN-138).
 */

export const dynamic = 'force-dynamic'

interface PageProps {
  readonly params: Promise<{ id: string }>
}

export default async function StudentProfilePage({ params }: PageProps) {
  const { id } = await params

  const branch = await readActiveBranchCookie()
  const { scope } = await requireOwner(branch)

  const student = await findStudentById(scope, id)
  if (student === null) notFound()

  const [enrollments, payments] = await Promise.all([
    findEnrollmentsOfStudent(scope, id),
    findPaymentsOfStudent(scope, id),
  ])

  const today = new Date()

  const history: EnrollmentHistory[] = await Promise.all(
    enrollments.map(async (enrollment) => {
      const byMonth = await findPaymentsByMonth(scope, enrollment.id)

      // O último mês é o de encerramento, quando houver: uma matrícula
      // encerrada em março não deve exibir abril em aberto para sempre.
      const last = startOfMonth(enrollment.endedAt ?? today)
      const cursor = startOfMonth(enrollment.startedAt)
      const months = []

      while (cursor.getTime() <= last.getTime()) {
        const month = new Date(cursor)
        const monthPayments = byMonth.get(monthKey(month)) ?? []

        // ⚠️ O valor em vigor é o DAQUELE mês, não o de hoje (RN-110).
        const inForce = amountInForce(enrollment, month)

        months.push({
          month,
          settlement: settlementOf(monthPayments, inForce),
          remaining: remainingFor(monthPayments, inForce),
          amountInForce: inForce,
        })

        cursor.setUTCMonth(cursor.getUTCMonth() + 1)
      }

      return {
        id: enrollment.id,
        className: enrollment.className,
        schedule: enrollment.schedule,
        active: enrollment.active,
        // Do mês mais recente para o mais antigo: a pergunta da família é
        // quase sempre sobre o mês corrente.
        months: months.reverse(),
      }
    }),
  )

  return <StudentProfile student={student} enrollments={history} payments={payments} />
}
