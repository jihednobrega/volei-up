'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { billingLinkAction } from '@/lib/actions/billing'

/**
 * Fluxo de aviso de cobrança — US-16.
 *
 * Compartilhado entre "Vencimentos de hoje" e "Atrasados": as duas listas
 * pedem o mesmo link de WhatsApp, só variando o mês de referência. Uma
 * segunda implementação divergente seria o risco real — duas telas
 * afirmando coisas diferentes sobre o mesmo aviso.
 */

export interface BillingPreview {
  readonly url: string
  readonly recipientName: string
  readonly recipientKind: 'GUARDIAN' | 'STUDENT'
  readonly message: string
}

export function useBillingReminder() {
  const router = useRouter()
  const [preview, setPreview] = useState<BillingPreview | null>(null)
  const [error, setError] = useState<string | undefined>(undefined)
  const [isPending, startTransition] = useTransition()

  function requestLink(enrollmentId: string, referenceMonth: string) {
    setError(undefined)

    startTransition(async () => {
      const formData = new FormData()
      formData.set('enrollmentId', enrollmentId)
      formData.set('referenceMonth', referenceMonth)

      const result = await billingLinkAction(formData)

      if (!result.ok) {
        setError(result.error)
        return
      }

      if ('kind' in result.data) {
        // Falta contato: leva à ficha em vez de travar (RN-152).
        router.push(`/students/${result.data.studentId}`)
        return
      }

      setPreview(result.data)
    })
  }

  return {
    preview,
    error,
    isPending,
    requestLink,
    closePreview: () => setPreview(null),
  }
}
