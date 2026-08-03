import { requireUser } from '@/lib/auth'
import { ChangePasswordForm } from '@/components/app/ChangePasswordForm'
import { SignOutButton } from '@/components/app/SignOutButton'

/**
 * Tela de troca de senha — RN-07.
 *
 * A guarda é chamada aqui mesmo existindo middleware (RN-22): o middleware
 * protege a navegação, a guarda protege a operação.
 */

export default async function ChangePasswordPage() {
  const { user } = await requireUser()

  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-5 py-10"
      data-testid="change-password-page"
    >
      <header className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold text-primary">Definir nova senha</h1>
        <p className="text-on-surface-muted">{user.name}</p>
      </header>

      <ChangePasswordForm required={user.mustChangePassword} />

      {/* Única saída possível quando a troca é obrigatória. */}
      <div className="text-center">
        <SignOutButton variant="ghost" />
      </div>
    </main>
  )
}
