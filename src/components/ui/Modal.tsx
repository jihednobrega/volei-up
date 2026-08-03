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
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-border bg-surface p-0 backdrop:bg-brand-900/50"
      data-testid={testId}
    >
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 id={`${testId}-title`} className="text-lg font-semibold text-on-surface">
            {title}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-touch min-w-[2.75rem] rounded-lg text-2xl leading-none text-on-surface-muted hover:bg-brand-50"
            data-testid={`${testId}-close-button`}
          >
            ×
          </button>
        </div>

        {children}
      </div>
    </dialog>
  )
}
