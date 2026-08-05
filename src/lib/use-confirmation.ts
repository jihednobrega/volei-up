'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * =============================================================================
 * CONFIRMAÇÃO EFÊMERA — operações que ficam na mesma tela
 * =============================================================================
 *
 * Cinco telas — alunos, despesas, turma, acessos e unidades — concluíam
 * operações fechando o modal e chamando `router.refresh()`, em silêncio. O dado
 * novo aparecia atrás do modal que se fechava, o que funciona como confirmação
 * implícita quando o item é visível, e não confirma nada quando a lista é longa
 * ou o item cadastrado ficou fora da tela.
 *
 * O fluxo de pagamento não usa isto: ele troca de rota, e por isso precisa de
 * `flash.ts`, que sobrevive à navegação.
 *
 * ⚠️ O temporizador é limpo no desmonte e a cada nova mensagem.
 *
 * Sem isso, duas operações seguidas deixariam dois temporizadores correndo, e o
 * primeiro apagaria a segunda mensagem antes da hora. É o tipo de defeito que
 * não aparece em teste e aparece em uso real, quando o dono cadastra três
 * alunos em sequência.
 * =============================================================================
 */

const DURATION_MS = 6000

export function useConfirmation(): readonly [string | null, (text: string) => void] {
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const confirm = useCallback((text: string) => {
    if (timer.current !== undefined) window.clearTimeout(timer.current)

    setMessage(text)
    timer.current = window.setTimeout(() => setMessage(null), DURATION_MS)
  }, [])

  useEffect(() => {
    return () => {
      if (timer.current !== undefined) window.clearTimeout(timer.current)
    }
  }, [])

  return [message, confirm] as const
}
