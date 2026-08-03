import type { Metadata, Viewport } from 'next'
import './globals.css'

/**
 * Layout raiz.
 *
 * `lang="pt-BR"` importa para leitores de tela: sem ele, a pronúncia sai em
 * inglês e a interface fica incompreensível para quem depende de áudio.
 */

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
    <html lang="pt-BR">
      <body className="min-h-dvh bg-surface text-on-surface antialiased">{children}</body>
    </html>
  )
}
