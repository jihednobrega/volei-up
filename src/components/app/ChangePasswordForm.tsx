'use client'

/**
 * Formulário de troca de senha — US-01, RN-01 a RN-08.
 *
 * Quando `required` é verdadeiro, o usuário chegou aqui por obrigação
 * (RN-07) e **não há caminho de saída** além de sair do sistema. Oferecer um
 * "voltar" anularia a regra: a senha definida pelo dono continuaria em uso.
 */

import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/Button'
import { Alert } from '@/components/ui/Alert'
import { Callout } from '@/components/ui/Callout'
import { ActionForm } from '@/components/ui/ActionForm'
import { Field } from '@/components/ui/Field'
import { changePasswordAction } from '@/lib/actions/auth'
import { MIN_PASSWORD_LENGTH } from '@/lib/domain/password'

interface ChangePasswordFormProps {
  readonly required: boolean
}

export function ChangePasswordForm({ required }: ChangePasswordFormProps) {
  const router = useRouter()
  const { update } = useSession()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | undefined>(undefined)
  const [done, setDone] = useState(false)

  function handleSubmit(formData: FormData) {
    setError(undefined)

    startTransition(async () => {
      const result = await changePasswordAction(formData)

      if (!result.ok) {
        setError(result.error)
        return
      }

      setDone(true)

      // A troca grava `mustChangePassword: false` no banco, mas o middleware
      // decide pelo token de sessão, não pelo banco (RN-22 vive na ação, não
      // aqui). Sem atualizar o token, ele continua marcando a troca como
      // pendente e redireciona de volta para cá — a tela ficava presa em
      // "Redirecionando…" porque o destino era sempre esta mesma página.
      await update({ mustChangePassword: false })

      router.replace('/')
      router.refresh()
    })
  }

  if (done) {
    return (
      <Alert tone="success" data-testid="change-password-success">
        Senha alterada. Redirecionando…
      </Alert>
    )
  }

  return (
    <ActionForm action={handleSubmit} className="flex w-full flex-col gap-5" noValidate>
      {required && (
        <Callout data-testid="change-password-required-notice">
          Por segurança, defina uma senha só sua antes de continuar.
        </Callout>
      )}

      <Field
        label="Senha atual"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        disabled={isPending}
        data-testid="change-password-current-input"
      />

      <Field
        label="Nova senha"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        required
        disabled={isPending}
        hint={`Pelo menos ${MIN_PASSWORD_LENGTH} caracteres. Evite senhas fáceis de adivinhar.`}
        data-testid="change-password-new-input"
      />

      <Field
        label="Repita a nova senha"
        name="confirmation"
        type="password"
        autoComplete="new-password"
        required
        disabled={isPending}
        data-testid="change-password-confirmation-input"
      />

      {error !== undefined && <Alert data-testid="change-password-error">{error}</Alert>}

      <Button
        type="submit"
        variant="accent"
        fullWidth
        disabled={isPending}
        data-testid="change-password-submit-button"
      >
        {isPending ? 'Salvando…' : 'Salvar nova senha'}
      </Button>
    </ActionForm>
  )
}

