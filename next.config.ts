import type { NextConfig } from 'next'

/**
 * Cabeçalhos de segurança exigidos pela regra SECURITY-04.
 *
 * ⚠️ **A política de conteúdo NÃO está aqui.** Ela é montada por requisição em
 * `src/middleware.ts`, porque precisa de um nonce novo a cada resposta.
 *
 * Motivo, descoberto ao clicar num botão pela primeira vez: com
 * `script-src 'self'` estático, os scripts **inline** que o Next injeta para
 * iniciar a hidratação são bloqueados. A página renderiza, o CSS carrega, e
 * **nada é interativo** — nenhum botão, nenhum formulário, em tela alguma.
 *
 * Definir a política em dois lugares também não funcionaria: dois cabeçalhos
 * de CSP valem pela interseção, e o estático voltaria a bloquear.
 */
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  // SECURITY-09: resposta de erro em produção não expõe detalhe interno.
  productionBrowserSourceMaps: false,

  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
}

export default nextConfig
