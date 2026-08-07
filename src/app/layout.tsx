import type { Metadata, Viewport } from 'next'
import { Archivo } from 'next/font/google'
import { AuthProvider } from '@/components/app/AuthProvider'
import './globals.css'

/**
 * Layout raiz.
 *
 * `lang="pt-BR"` importa para leitores de tela: sem ele, a pronúncia sai em
 * inglês e a interface fica incompreensível para quem depende de áudio.
 */

/**
 * =============================================================================
 * FONTE INSTITUCIONAL — encerra a pendência I-05
 * =============================================================================
 *
 * Até aqui o produto usava pilha de sistema. O argumento original era bom
 * — "zero requisição de rede" — mas `next/font` resolve isso: a fonte é
 * **baixada no build e servida pelo próprio domínio**. Nenhuma requisição a
 * host externo em tempo de execução.
 *
 * ⚠️ Isso importa mais aqui do que no projeto médio: o CSP aplica nonce por
 * requisição com `strict-dynamic`, e já derrubou a interatividade da aplicação
 * inteira uma vez. Fonte self-hosted não acrescenta origem nenhuma ao
 * `font-src`, então não há o que relaxar.
 *
 * ⚠️ Por que Archivo e não Inter ou Roboto.
 *
 * É uma grotesca de contraste baixo desenhada para legibilidade em corpo
 * pequeno sob condição ruim — que é literalmente o contexto deste produto,
 * lido na beira da quadra sob sol forte. O eixo variável dá peso 400 a 700 num
 * arquivo só, e o caráter levemente atlético combina com o domínio sem custar
 * uma segunda família.
 *
 * `display: swap` — o texto aparece na pilha de sistema e troca quando a
 * fonte chega. Nunca há tela em branco esperando fonte.
 * =============================================================================
 */
const archivo = Archivo({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  display: 'swap',
  variable: '--font-archivo',
})

export const metadata: Metadata = {
  title: 'Vôlei UP — Gestão',
  description: 'Sistema de gestão da Escola de Vôlei UP',
  // Sistema interno: não deve ser indexado por buscadores.
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Não bloquear o zoom: impedir ampliação prejudica quem tem baixa visão
  // e é uma falha de acessibilidade comum em aplicações mobile-first.
  maximumScale: 5,
  themeColor: '#102544',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    /*
      ⚠️ `bg-surface-sunken`, não `bg-surface`.

      O fundo do app é RECUADO de propósito: é o que faz o card existir como
      plano em vez de depender de uma borda quase invisível. Antes esta linha
      dizia `bg-surface` (branco) e, por ser classe utilitária, vencia a regra
      de `@layer base` no globals.css — o fundo recuado estava declarado e não
      valia.
    */
    <html lang="pt-BR" className={archivo.variable}>
      <body className="min-h-dvh bg-surface-sunken text-on-surface antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
