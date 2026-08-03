'use client'

/**
 * Fronteira de erro global — LC-03, SECURITY-15.
 *
 * Captura falhas do layout raiz, quando nem a estrutura da página carregou.
 * Por isso precisa renderizar as próprias tags `html` e `body`, e não pode
 * depender de estilos da aplicação — eles podem ser justamente o que falhou.
 */

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="pt-BR">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'system-ui, sans-serif',
          backgroundColor: '#ffffff',
          color: '#0b1a31',
        }}
      >
        <main
          style={{ maxWidth: '28rem', padding: '1.5rem', textAlign: 'center' }}
          data-testid="global-error-container"
        >
          <h1 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>
            O sistema está temporariamente indisponível
          </h1>

          <p style={{ marginBottom: '1.5rem', color: '#1a3358' }}>
            Tente novamente em alguns instantes. Se o problema continuar, avise o
            responsável pelo sistema.
          </p>

          <button
            type="button"
            onClick={reset}
            style={{
              minHeight: '2.75rem',
              padding: '0 1.5rem',
              border: 'none',
              borderRadius: '0.5rem',
              /* Coral com texto marinho: 5,5:1, aprovado em AA.
                 Texto branco sobre coral daria 2,8:1 e reprovaria. */
              backgroundColor: '#fd6b5e',
              color: '#102544',
              fontSize: '1rem',
              fontWeight: 500,
              cursor: 'pointer',
            }}
            data-testid="global-error-retry-button"
          >
            Tentar novamente
          </button>

          {error.digest !== undefined && (
            <p style={{ marginTop: '1.5rem', fontSize: '0.875rem', color: '#4a6a9e' }}>
              Código para suporte: <span style={{ fontFamily: 'monospace' }}>{error.digest}</span>
            </p>
          )}
        </main>
      </body>
    </html>
  )
}
