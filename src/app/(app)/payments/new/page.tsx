import { requireOwner } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { findLastPaymentMethod, findPayableStudents } from '@/lib/db/payments'
import { PaymentLauncher } from '@/components/app/PaymentLauncher'

/**
 * Lançamento de pagamento — US-14, a história crítica da U3.
 *
 * ⚠️ Rota exclusiva do dono. `requireOwner` nega antes de qualquer consulta, e
 * cada ação nega de novo por conta própria (RN-138).
 *
 * ⚠️ Sem cache (PD-01, D-09). Um valor financeiro desatualizado reproduziria a
 * sensação da planilha não confiável — o problema que o sistema veio resolver.
 */

export const dynamic = 'force-dynamic'

export default async function NewPaymentPage() {
  const branch = await readActiveBranchCookie()
  const { scope } = await requireOwner(branch)

  const [students, lastMethod] = await Promise.all([
    findPayableStudents(scope),
    findLastPaymentMethod(scope),
  ])

  return <PaymentLauncher students={students} lastMethod={lastMethod} />
}
