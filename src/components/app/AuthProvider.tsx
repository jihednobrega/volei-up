'use client'

/**
 * Provedor de sessão do NextAuth — RN-07.
 *
 * ⚠️ Existe só para expor `useSession().update()` ao cliente. É o que
 * permite atualizar o token de sessão (e o campo `mustChangePassword` nele)
 * sem exigir login de novo, depois que o dono troca a própria senha — ver
 * `ChangePasswordForm`.
 *
 * Não muda a fronteira de segurança: o middleware continua sendo a camada
 * mais fraca (RN-22), e a sessão aqui é só o que o navegador já tinha.
 */

import { SessionProvider } from 'next-auth/react'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>
}
