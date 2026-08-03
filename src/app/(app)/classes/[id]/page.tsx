import { notFound } from 'next/navigation'

import { requireOwner } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { findClassById } from '@/lib/db/classes'
import { findEnrollmentsOfClass } from '@/lib/db/enrollments'
import { ClassDetailView } from '@/components/app/ClassDetailView'

/**
 * Detalhe da turma — US-08, US-10, US-12.
 *
 * ⚠️ Exclusiva do dono. O professor chega à lista de chamada pela tela
 * inicial, direto no dia — nunca por aqui, onde há valores.
 *
 * `findClassById` filtra pelo escopo de filial, então uma turma de outra
 * filial devolve `null` e vira 404: a resposta é a mesma de uma turma
 * inexistente, sem revelar que ela existe em outro lugar (RN-103).
 */

export const dynamic = 'force-dynamic'

interface PageProps {
  readonly params: Promise<{ id: string }>
}

export default async function ClassDetailPage({ params }: PageProps) {
  const { id } = await params

  const branch = await readActiveBranchCookie()
  const { scope } = await requireOwner(branch)

  const classDetail = await findClassById(scope, id)
  if (classDetail === null) notFound()

  const enrollments = await findEnrollmentsOfClass(scope, id)

  return <ClassDetailView classDetail={classDetail} enrollments={enrollments} />
}
