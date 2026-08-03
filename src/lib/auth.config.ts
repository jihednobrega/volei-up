/**
 * =============================================================================
 * CONFIGURAÇÃO DE AUTENTICAÇÃO COMPATÍVEL COM O AMBIENTE DE BORDA
 * =============================================================================
 *
 * ⚠️ **Este arquivo não pode importar banco, hash de senha nem módulo nativo
 * do Node.** Ele é carregado pelo `middleware.ts`, que roda no ambiente de
 * borda (Edge Runtime) da Vercel — onde `node:crypto`, `AsyncLocalStorage` e
 * binários nativos como o argon2 **não existem**.
 *
 * ---------------------------------------------------------------------------
 * POR QUE ESTE ARQUIVO EXISTE
 * ---------------------------------------------------------------------------
 *
 * O middleware precisa saber se há sessão e qual é o papel do usuário. Essa
 * informação já está no token, e ler o token não exige banco.
 *
 * Sem esta separação, importar `auth` no middleware arrastaria junto o Prisma,
 * o argon2 e o `AsyncLocalStorage` — e a compilação falha, porque nada disso
 * existe na borda.
 *
 * Descoberto no primeiro `next build` do projeto: nem a verificação de tipos
 * nem os testes pegam isso, porque o problema é de **ambiente de execução**,
 * não de tipo nem de lógica.
 *
 * ---------------------------------------------------------------------------
 * A DIVISÃO
 * ---------------------------------------------------------------------------
 *
 *   auth.config.ts   sessão, páginas, callbacks de token   → borda e servidor
 *   auth.ts          provedor de credenciais e guardas      → apenas servidor
 *
 * A verificação de senha vive em `auth.ts` porque precisa do banco e do
 * argon2. O middleware nunca verifica senha — ele só lê o token de quem já
 * entrou.
 * =============================================================================
 */

import type { NextAuthConfig } from 'next-auth'
import type { Role } from '@prisma/client'

export const authConfig = {
  session: {
    strategy: 'jwt',
    // Q6=B: sessão longa. O dono usa o sistema em rajadas de segundos, várias
    // vezes ao dia. Exigir nova entrada a cada sessão destruiria a meta de
    // três toques do RNF-02. O bloqueio de tela do celular é a primeira
    // barreira.
    maxAge: 30 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },

  pages: {
    signIn: '/login',
    error: '/login',
  },

  // ⚠️ Vazio aqui, de propósito. O provedor de credenciais é acrescentado em
  // `auth.ts`, porque precisa do banco e do argon2.
  providers: [],

  callbacks: {
    jwt({ token, user, trigger }) {
      if (user) {
        token['id'] = user.id
        token['role'] = (user as { role: Role }).role
        token['mustChangePassword'] = (user as { mustChangePassword: boolean })
          .mustChangePassword
      }
      // Após troca de senha, a sessão é atualizada sem exigir nova entrada.
      if (trigger === 'update') {
        token['mustChangePassword'] = false
      }
      return token
    },

    session({ session, token }) {
      session.user.id = token['id'] as string
      session.user.role = token['role'] as Role
      session.user.mustChangePassword = token['mustChangePassword'] as boolean
      return session
    },
  },
} satisfies NextAuthConfig
