import Image from 'next/image'
import { Suspense } from 'react'
import { SignInForm } from '@/components/app/SignInForm'

/**
 * Tela de entrada — US-01.
 *
 * Rota pública, e a **única** do sistema. Todo o restante exige sessão.
 * É por isso que ela concentra a proteção contra força bruta (PS-03).
 */

/**
 * =============================================================================
 * ⚠️ RENDERIZAÇÃO DINÂMICA OBRIGATÓRIA — NÃO REMOVER
 * =============================================================================
 *
 * Não é preferência de cache: sem isto, **o login não funciona em produção**.
 *
 * A CSP monta um nonce novo a cada requisição no middleware (D-33), e o Next
 * aplica esse nonce aos seus scripts **no momento em que renderiza a página**.
 * Uma rota estática é renderizada no build, quando esse nonce ainda não
 * existe — o HTML sai sem nonce nenhum, e em produção o navegador recusa todos
 * os scripts por violar `script-src 'self' 'nonce-...' 'strict-dynamic'`.
 *
 * O sintoma é exatamente o de D-33, e igualmente silencioso: a página
 * renderiza, o CSS carrega, e o formulário **não aparece** — o `SignInForm`
 * vive dentro de um `<Suspense>` que nunca resolve porque a hidratação nunca
 * acontece. Sem erro visível, sem requisição, sem registro no servidor.
 *
 * Verificado com build de produção: sem esta linha, 15 testes e2e falham e a
 * captura de tela mostra a tela de entrada com título e subtítulo, sem campos.
 *
 * Vale o mesmo para `/change-password`, pelo mesmo motivo.
 * =============================================================================
 */
export const dynamic = 'force-dynamic'

export default function LoginPage() {
  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-5 py-10"
      data-testid="login-page"
    >
      <header className="flex flex-col items-center gap-tight">
        <Image
          src="/volei-up-logo.png"
          alt="Vôlei UP"
          width={100}
          height={64}
          priority
        />
        <p className="text-on-surface-muted">Entre para acessar o sistema</p>
      </header>

      {/* `useSearchParams` exige fronteira de suspensão nesta rota. */}
      <Suspense fallback={<div className="h-64" aria-hidden />}>
        <SignInForm />
      </Suspense>
    </main>
  )
}
