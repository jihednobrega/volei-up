'use client'

/**
 * Formulário de entrada — US-01.
 *
 * A validação aqui existe apenas para retorno imediato. A decisão é do
 * servidor (RNF-11) — nenhuma regra vive somente no cliente.
 *
 * ⚠️ A mensagem de erro é sempre a que o servidor devolve, sem interpretação
 * nem enriquecimento. Distinguir "e-mail não existe" de "senha incorreta"
 * aqui anularia a proteção da RN-09 construída no servidor.
 */

import { useRouter, useSearchParams } from 'next/navigation'
import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { ActionForm } from '@/components/ui/ActionForm'
import { Field } from '@/components/ui/Field'
import { signInAction } from '@/lib/actions/auth'

export function SignInForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | undefined>(undefined)

  function handleSubmit(formData: FormData) {
    setError(undefined)

    startTransition(async () => {
      const result = await signInAction(formData)

      if (!result.ok) {
        setError(result.error)
        return
      }

      // O destino pretendido é preservado pelo middleware quando a sessão
      // expira no meio de uma navegação.
      const next = searchParams.get('next')
      router.replace(next !== null && next.startsWith('/') ? next : '/')
      router.refresh()
    })
  }

  return (
    <ActionForm action={handleSubmit} className="flex w-full flex-col gap-5" noValidate>
      <Field
        label="E-mail"
        name="email"
        type="email"
        autoComplete="username"
        inputMode="email"
        autoCapitalize="none"
        autoCorrect="off"
        required
        disabled={isPending}
        data-testid="signin-form-email-input"
      />

      <Field
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        disabled={isPending}
        data-testid="signin-form-password-input"
      />

      {error !== undefined && (
        <p
          role="alert"
          className="rounded-lg bg-accent-50 px-3 py-2 text-sm font-medium text-danger"
          data-testid="signin-form-error"
        >
          {error}
        </p>
      )}

      <Button
        type="submit"
        variant="accent"
        fullWidth
        disabled={isPending}
        data-testid="signin-form-submit-button"
      >
        {isPending ? 'Entrando…' : 'Entrar'}
      </Button>
    </ActionForm>
  )
}

