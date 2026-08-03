import { requireOwner } from '@/lib/auth'
import { readActiveBranchCookie } from '@/lib/actions/branches'
import { getBillingTemplateAction } from '@/lib/actions/billing'
import { DEFAULT_BILLING_MESSAGE } from '@/lib/domain/billing'
import { BillingMessageForm } from '@/components/app/BillingMessageForm'

/**
 * Texto da mensagem de cobrança — US-16, Q1=C.
 *
 * ⚠️ Exclusiva do dono. O texto vai para as famílias em nome da escola.
 */

export const dynamic = 'force-dynamic'

export default async function BillingMessagePage() {
  const branch = await readActiveBranchCookie()
  await requireOwner(branch)

  const template = await getBillingTemplateAction()

  return (
    <BillingMessageForm
      initialBody={template.ok ? template.data : DEFAULT_BILLING_MESSAGE}
    />
  )
}
