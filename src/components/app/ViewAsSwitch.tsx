'use client'

/**
 * "Ver como professor" — pré-visualização de papel, US-19.
 *
 * Só renderizado para o dono (`canPreviewAsTeacher`, decidido no servidor).
 * Troca a casca da tela; não altera autorização nenhuma — ver o cabeçalho de
 * `lib/actions/view-as.ts`.
 *
 * ⚠️ Botão de ação, não seletor de valor. O rótulo descreve o que o clique
 * FAZ ("Ver como professor" / "Voltar para administrador"), nunca o que está
 * selecionado agora — um `<select>` mostrando "Administrador" não diz a quem
 * olha rápido se aquilo é o papel atual ou o destino da troca.
 */

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { GraduationCap, ShieldCheck } from 'lucide-react'
import { setViewAsRoleAction } from '@/lib/actions/view-as'

interface ViewAsSwitchProps {
  readonly previewingAsTeacher: boolean
  /** Estilo claro (faixa branca do desktop) ou invertido (cabeçalho marinho do mobile). */
  readonly variant?: 'default' | 'inverse'
}

export function ViewAsSwitch({ previewingAsTeacher, variant = 'default' }: ViewAsSwitchProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleClick() {
    const nextAsTeacher = !previewingAsTeacher

    const formData = new FormData()
    formData.set('asTeacher', String(nextAsTeacher))
    startTransition(async () => {
      await setViewAsRoleAction(formData)

      // O professor só alcança '/'. Trocar para a prévia dele em qualquer
      // outra tela (ex.: Relatórios) deixaria a página do dono renderizada
      // por baixo, como se o professor tivesse acesso a ela — a troca é só
      // de casca, então o redirecionamento é quem garante a ilusão certa.
      if (nextAsTeacher) router.push('/')
      router.refresh()
    })
  }

  const Icon = previewingAsTeacher ? ShieldCheck : GraduationCap
  const label = previewingAsTeacher ? 'Voltar para administrador' : 'Ver como professor'

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      className={
        variant === 'inverse'
          ? 'flex min-h-touch items-center gap-tight whitespace-nowrap rounded-full border border-white/30 bg-transparent px-4 text-sm text-on-primary'
          : 'flex min-h-touch items-center gap-tight whitespace-nowrap rounded-full border border-border-strong bg-surface px-5 text-sm text-on-surface'
      }
      data-testid="view-as-switch"
    >
      <Icon size={16} aria-hidden="true" />
      {label}
    </button>
  )
}
