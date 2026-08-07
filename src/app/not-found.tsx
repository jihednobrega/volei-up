import Link from 'next/link'

/**
 * Endereço inexistente — fora da área autenticada.
 *
 * Cobre o que não cai no `not-found.tsx` do grupo `(app)`: URL digitada errada
 * antes do login, link quebrado compartilhado por fora, rota que não existe.
 *
 * Sem cabeçalho de navegação aqui, porque não há sessão garantida — o único
 * caminho oferecido é a entrada do sistema.
 */

export default function NotFound() {
  return (
    <main
      className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-loose px-5 py-10"
      data-testid="root-not-found"
    >
      <header className="flex flex-col gap-tight">
        <h1 className="text-title font-bold tracking-tight text-primary">Endereço não encontrado</h1>
        <p className="text-on-surface-muted">
          Esta página não existe. Confira o endereço ou entre no sistema para continuar.
        </p>
      </header>

      <div>
        <Link
          href="/"
          className="flex min-h-touch items-center justify-center rounded-control bg-accent px-6 font-medium text-on-accent transition-colors hover:bg-accent-500"
          data-testid="root-not-found-home-link"
        >
          Ir para o início
        </Link>
      </div>
    </main>
  )
}
