/**
 * Middleware de rota — PS-01, camada 1 da defesa em profundidade.
 *
 * ⚠️ Esta é a camada mais fraca das três, de propósito. Ela protege a
 * **navegação**, não a operação. A verificação que decide é a guarda dentro
 * de cada ação (RN-22) — e a projeção da consulta é a terceira camada.
 *
 * Middleware sozinho não é fronteira de segurança: ele não enxerga o banco,
 * trabalha com o conteúdo do token e pode ser contornado por qualquer
 * chamada que não passe por navegação.
 */

import { NextResponse } from 'next/server'
import NextAuth from 'next-auth'

// ⚠️ Importa `auth.config`, **não** `auth`.
//
// O middleware roda no ambiente de borda, onde `node:crypto`,
// `AsyncLocalStorage` e binários nativos como o argon2 não existem. Importar
// `@/lib/auth` arrastaria Prisma e argon2 para cá, e a compilação falha.
//
// Ler o token não precisa de nada disso. A verificação de senha acontece no
// servidor, em `auth.ts`.
import { authConfig } from '@/lib/auth.config'

const { auth } = NextAuth(authConfig)

/** Rotas alcançáveis sem sessão. */
const PUBLIC_ROUTES = ['/login'] as const

/** Rota de troca obrigatória de senha (RN-07). */
const CHANGE_PASSWORD_ROUTE = '/change-password'

/**
 * Prefixos que só o dono navega.
 *
 * ⚠️ **Isto continua não sendo controle de acesso.** A D-10 permanece de pé: a
 * fronteira real é a guarda dentro de cada ação e a projeção da consulta. Esta
 * lista existe por um motivo **operacional**, não de segurança.
 *
 * Sem ela, o professor que digitasse `/reports` chegava à página, a guarda
 * lançava, e a resposta saía como **HTTP 500**. Ele via "Acesso negado"
 * corretamente e nada vazava — mas cada navegação negada virava um erro de
 * servidor no registro, e um 500 de verdade ficaria enterrado no meio deles.
 *
 * Redirecionar aqui devolve o registro à sua função: erro de servidor volta a
 * significar que algo quebrou.
 */
const OWNER_ONLY_PREFIXES = [
  '/students',
  '/payments',
  '/expenses',
  '/reports',
  '/settings',
  '/users',
  '/branches',
] as const

/**
 * Decide se a rota é exclusiva do dono.
 *
 * ⚠️ `/classes` exige cuidado, e é o único caso irregular:
 *
 *   /classes                      dono      — lista de turmas
 *   /classes/<id>                 AMBOS     — detalhe: dono vê valores,
 *                                              professor vê os dias de treino
 *   /classes/<id>/<dia>           AMBOS     — a lista de chamada
 *
 * O professor precisa da segunda e da terceira, mas não da primeira — a lista
 * inteira de turmas da filial, com contagem de matrícula, não é dele. Por
 * isso a verificação conta segmentos em vez de comparar prefixo: só a rota
 * de exatamente dois segmentos (`/classes`) fica de fora.
 *
 * A página em `/classes/<id>` decide sozinha o que renderizar por papel — é
 * ela quem nunca busca o dado financeiro para o professor (INV-06), não este
 * middleware, que é a camada mais fraca das três (RN-22).
 */
function isOwnerOnly(pathname: string): boolean {
  if (OWNER_ONLY_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return true
  }

  if (pathname.startsWith('/classes')) {
    // ['', 'classes'] — só a lista inteira é exclusiva do dono.
    const isClassList = pathname.split('/').length === 2
    return isClassList
  }

  return false
}

/**
 * Monta a política de conteúdo com um nonce novo a cada requisição — SECURITY-04.
 *
 * ⚠️ **O nonce é obrigatório, não refinamento.** O Next.js injeta scripts
 * inline para iniciar a hidratação. Com `script-src 'self'` puro eles são
 * bloqueados, e a aplicação inteira fica sem interatividade: a página aparece,
 * o CSS carrega, e nenhum botão funciona.
 *
 * O Next lê este cabeçalho **das headers da requisição** e aplica o mesmo nonce
 * aos scripts que emite. Por isso ele é definido nos dois lados.
 *
 * `'strict-dynamic'` permite que o script inicial, já autorizado pelo nonce,
 * carregue os demais pacotes. Sem ele, cada pacote precisaria de nonce próprio.
 *
 * `'unsafe-eval'` entra **apenas em desenvolvimento**: a recarga automática do
 * Next depende de `eval`. Em produção fica de fora.
 */
function buildContentSecurityPolicy(nonce: string): string {
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    ...(process.env.NODE_ENV === 'development' ? ["'unsafe-eval'"] : []),
  ].join(' ')

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    // O Next injeta estilos críticos inline. Exceção consciente, já registrada.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join('; ')
}

/** Resposta com o nonce propagado para o Next e para o navegador. */
function withPolicy(
  request: Parameters<Parameters<typeof auth>[0]>[0],
  build: (init: { request: { headers: Headers } }) => NextResponse,
): NextResponse {
  const nonce = crypto.randomUUID()
  const policy = buildContentSecurityPolicy(nonce)

  const headers = new Headers(request.headers)
  headers.set('x-nonce', nonce)
  // ⚠️ O Next lê a política **daqui** para aplicar o nonce aos seus scripts.
  headers.set('Content-Security-Policy', policy)

  const response = build({ request: { headers } })
  response.headers.set('Content-Security-Policy', policy)
  return response
}

export default auth((request) => {
  const { pathname } = request.nextUrl
  const session = request.auth

  const isPublic = PUBLIC_ROUTES.some((route) => pathname.startsWith(route))
  const isChangePassword = pathname.startsWith(CHANGE_PASSWORD_ROUTE)

  // Sem sessão: só rotas públicas.
  if (session === null) {
    if (isPublic) return withPolicy(request, (init) => NextResponse.next(init))

    const target = new URL('/login', request.url)
    // Preserva o destino pretendido para retomar após a entrada.
    if (pathname !== '/') target.searchParams.set('next', pathname)
    return withPolicy(request, () => NextResponse.redirect(target))
  }

  // RN-07: quem precisa trocar a senha não alcança nenhuma outra tela até
  // concluir a troca. Sem esta regra, a senha definida pelo dono continuaria
  // em uso indefinidamente.
  if (session.user.mustChangePassword && !isChangePassword) {
    return withPolicy(request, () => NextResponse.redirect(new URL(CHANGE_PASSWORD_ROUTE, request.url)))
  }

  // Com sessão válida, a tela de entrada não faz sentido.
  if (isPublic) {
    return withPolicy(request, () => NextResponse.redirect(new URL('/', request.url)))
  }

  // Professor em rota do dono volta para a tela dele.
  //
  // ⚠️ Se esta verificação for removida, **nada fica inseguro** — a guarda da
  // página continua negando. O que se perde é o registro limpo: as negações
  // voltam a sair como 500.
  if (session.user.role !== 'OWNER' && isOwnerOnly(pathname)) {
    return withPolicy(request, () => NextResponse.redirect(new URL('/', request.url)))
  }

  return withPolicy(request, (init) => NextResponse.next(init))
})

export const config = {
  matcher: [
    /*
     * Todas as rotas, exceto:
     *   - api          rotas de API têm a própria proteção
     *   - _next        artefatos do framework
     *   - arquivos     estáticos com extensão
     */
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.).*)',
  ],
}
