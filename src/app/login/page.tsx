import { Suspense } from 'react'
import { SignInForm } from '@/components/app/SignInForm'

/**
 * Tela de entrada — US-01.
 *
 * Rota pública, e a **única** do sistema. Todo o restante exige sessão.
 * É por isso que ela concentra a proteção contra força bruta (PS-03).
 */

export default function LoginPage() {
  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-5 py-10"
      data-testid="login-page"
    >
      <header className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-semibold text-primary">Vôlei UP</h1>
        <p className="text-on-surface-muted">Entre para acessar o sistema</p>
      </header>

      {/* `useSearchParams` exige fronteira de suspensão nesta rota. */}
      <Suspense fallback={<div className="h-64" aria-hidden />}>
        <SignInForm />
      </Suspense>
    </main>
  )
}
