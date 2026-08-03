import { requireOwner } from '@/lib/auth'
import { findAllBranches } from '@/lib/db/branches'
import { BranchManagement } from '@/components/app/BranchManagement'

/**
 * Tela de gestão de unidades — US-21.
 *
 * Exclusiva do dono. Existe mesmo com uma única unidade, porque é aqui que a
 * segunda é cadastrada — o que é distinto do seletor no cabeçalho, que só
 * aparece quando há duas (RN-47).
 */

export const dynamic = 'force-dynamic'

export default async function BranchesPage() {
  await requireOwner()

  const branches = await findAllBranches()

  return <BranchManagement branches={branches} />
}
