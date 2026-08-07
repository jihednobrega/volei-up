'use client'

import { useEffect, useState } from 'react'

import { Alert } from '@/components/ui/Alert'
import { readFlash, type FlashMessage } from '@/lib/flash'

/**
 * Exibe a confirmação deixada pela tela anterior.
 *
 * ⚠️ Lê no efeito, não na renderização.
 *
 * `sessionStorage` não existe no servidor. Ler durante a renderização faria o
 * HTML do servidor divergir do primeiro render do cliente, e o React acusaria
 * erro de hidratação. Lendo no efeito, o primeiro render é vazio nos dois
 * lados e a mensagem entra depois.
 *
 * ⚠️ Some sozinha, e isso é decisão de acessibilidade além de estética.
 *
 * Uma confirmação que exige ser fechada vira mais um alvo de toque no caminho
 * de quem está em pé na quadra com o pai do aluno esperando. Oito segundos é
 * tempo de ler duas linhas sem pressa; `role="status"` garante que o leitor de
 * tela anuncie mesmo que ela já tenha sumido visualmente.
 */

const DURATION_MS = 8000

export function FlashBanner() {
  const [message, setMessage] = useState<FlashMessage | null>(null)

  useEffect(() => {
    const found = readFlash()
    if (found === null) return

    setMessage(found)

    const timer = window.setTimeout(() => setMessage(null), DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [])

  if (message === null) return null

  return (
    <Alert tone={message.tone === 'success' ? 'success' : 'info'} data-testid="flash-banner">
      {message.text}
    </Alert>
  )
}
