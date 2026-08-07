'use client'

/**
 * Fronteira de erro de rota — LC-03, SECURITY-15, RNF-17.
 *
 * Exibe mensagem genérica. O detalhe do erro fica apenas no registro
 * interno — mensagem de exceção pode conter trecho de consulta, e consultas
 * carregam parâmetros que podem ser dado pessoal.
 */

import { useEffect } from 'react'

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // O `digest` é o identificador que a plataforma atribui ao erro no
    // registro do servidor. É o que permite localizar o detalhe sem expô-lo
    // aqui.
    console.error(
      JSON.stringify({
        level: 'error',
        category: 'application',
        message: 'Erro de rota',
        digest: error.digest ?? null,
        errorName: error.name,
      }),
    )
  }, [error])

  return (
    <main
      className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-loose px-4 text-center"
      data-testid="route-error-container"
    >
      <h1 className="text-2xl font-semibold text-brand-800">Algo não funcionou</h1>

      <p className="text-brand-600">
        Não foi possível carregar esta página. Tente novamente em alguns instantes.
      </p>

      <button
        type="button"
        onClick={reset}
        className="min-h-touch rounded-lg bg-accent px-6 font-medium text-on-accent transition-colors hover:bg-accent-500"
        data-testid="route-error-retry-button"
      >
        Tentar novamente
      </button>

      {error.digest !== undefined && (
        <p className="text-sm text-brand-400">
          Código para suporte: <span className="font-mono">{error.digest}</span>
        </p>
      )}
    </main>
  )
}
