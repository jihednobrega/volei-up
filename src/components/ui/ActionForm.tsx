'use client'

import type { FormHTMLAttributes, ReactNode } from 'react'

/**
 * =============================================================================
 * FORMULÁRIO COM AÇÃO DE CLIENTE — COMPATÍVEL COM A NOSSA CSP
 * =============================================================================
 *
 * ⚠️ **Use este componente, não `<form action={função}>`.**
 *
 * ---------------------------------------------------------------------------
 * O PROBLEMA QUE ELE RESOLVE
 * ---------------------------------------------------------------------------
 *
 * Quando o React recebe uma **função de cliente** em `action`, ele renderiza o
 * formulário com um marcador:
 *
 *     action="javascript:throw new Error('React form unexpectedly submitted.')"
 *
 * A ideia é que o React intercepte o envio antes de o navegador navegar. Mas a
 * política de segurança deste projeto (`next.config.ts`) declara:
 *
 *     form-action 'self'
 *
 * O navegador avalia o destino do formulário **antes** de o React interceptar,
 * vê uma URL `javascript:`, e **bloqueia o envio**. O console mostra:
 *
 *     Sending form data to 'javascript:throw ...' violates the following
 *     Content Security Policy directive: "form-action 'self'".
 *
 * Sintoma para quem usa: o botão não faz nada. Sem erro na tela, sem
 * requisição, sem registro no servidor.
 *
 * ---------------------------------------------------------------------------
 * POR QUE NÃO AFROUXAR A CSP
 * ---------------------------------------------------------------------------
 *
 * Permitir `javascript:` em `form-action` abriria um vetor de sequestro de
 * formulário para resolver um detalhe de implementação do React. A política
 * está certa; o padrão de código é que precisa mudar.
 *
 * ---------------------------------------------------------------------------
 * COMO ESTE COMPONENTE RESOLVE
 * ---------------------------------------------------------------------------
 *
 * Usa `onSubmit` com `preventDefault`. O `<form>` renderizado **não tem
 * atributo `action` algum** — não há URL para a CSP avaliar, e o envio nunca
 * chega a ser um envio de navegador.
 *
 * A chamada continua parecendo a de antes: `<ActionForm action={fn}>`.
 *
 * ⚠️ Ações de servidor (`'use server'`) passadas direto a `<form action={...}>`
 * **não** têm este problema: o React renderiza um POST para a própria origem,
 * que a CSP permite. O problema é exclusivo de função de cliente.
 * =============================================================================
 */

interface ActionFormProps
  extends Omit<FormHTMLAttributes<HTMLFormElement>, 'action' | 'onSubmit'> {
  readonly action: (formData: FormData) => void | Promise<void>
  readonly children: ReactNode
}

export function ActionForm({ action, children, ...rest }: ActionFormProps) {
  return (
    <form
      {...rest}
      onSubmit={(event) => {
        event.preventDefault()
        void action(new FormData(event.currentTarget))
      }}
    >
      {children}
    </form>
  )
}

