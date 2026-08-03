/**
 * Endpoints do Auth.js.
 *
 * ⚠️ **Sem este arquivo, a autenticação não funciona.**
 *
 * O `auth.ts` exporta `handlers`, mas exportar não monta rota alguma: o
 * Next.js só serve o que existe em `src/app`. Sem esta rota, `/api/auth/csrf`,
 * `/api/auth/session` e o callback de credenciais devolvem **404**, e o
 * formulário de entrada não tem como concluir o fluxo.
 *
 * O sintoma engana: a tela de login renderiza, o botão existe e o clique não
 * produz erro visível — porque a falha acontece na rota que não existe, não no
 * componente.
 *
 * Descoberto ao exercitar a autenticação por HTTP pela primeira vez. Nem a
 * verificação de tipos, nem os 582 testes, nem o `next build` pegam a ausência
 * de um arquivo de rota — nenhum deles sabe quais rotas *deveriam* existir.
 */

import { handlers } from '@/lib/auth'

export const { GET, POST } = handlers
