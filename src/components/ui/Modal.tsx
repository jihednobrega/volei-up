'use client'

import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

/**
 * Modal — RNF-05.
 *
 * Usa o elemento `<dialog>` nativo, que entrega **prisão de foco e fechamento
 * por Escape** sem implementação própria. Reimplementar isso à mão é a origem
 * mais comum de armadilhas de foco em aplicações web — o usuário de teclado
 * entra no modal e não consegue sair.
 */

interface ModalProps {
  readonly open: boolean
  readonly title: string
  readonly onClose: () => void
  readonly children: ReactNode
  readonly 'data-testid': string
}

export function Modal({ open, title, onClose, children, 'data-testid': testId }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog === null) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      /* Fecha ao tocar fora — comportamento esperado em celular. */
      onClick={(event) => {
        if (event.target === ref.current) onClose()
      }}
      aria-labelledby={`${testId}-title`}
      /* Raio e sombra de OVERLAY, não de card. Antes o modal tinha
         exatamente o mesmo tratamento de um item de lista — mesma borda,
         mesmo raio, nenhuma elevação — e só o backdrop o distinguia. */
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-overlay border border-border bg-surface p-0 shadow-overlay backdrop:bg-brand-900/50"
      data-testid={testId}
    >
      <div className="flex flex-col gap-base p-5">
        <div className="flex items-start justify-between gap-snug">
          <h2 id={`${testId}-title`} className="text-section font-bold text-on-surface">
            {title}
          </h2>

          {/*
            ⚠️ SVG, não o caractere `×`.

            O glifo multiplicação depende da fonte para o alinhamento óptico, e
            este produto renderiza em Segoe UI, SF e Roboto conforme o
            aparelho — o `×` cai em alturas diferentes em cada um, e nenhuma
            regra de CSS corrige isso de forma confiável.

            `aria-label` no botão e `aria-hidden` no ícone: o leitor de tela
            anuncia "Fechar" e ignora o desenho.
          */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex min-h-touch min-w-[2.75rem] items-center justify-center rounded-control text-on-surface-muted transition-colors hover:bg-surface-muted"
            data-testid={`${testId}-close-button`}
          >
            <svg
              aria-hidden
              viewBox="0 0 16 16"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            >
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
            </svg>
          </button>
        </div>

        {children}
      </div>
    </dialog>
  )
}
