'use client'

/**
 * Seletor de filial — RF-55, RN-47.
 *
 * =============================================================================
 * ⚠️ COM UMA ÚNICA FILIAL, ESTE COMPONENTE NÃO É RENDERIZADO
 * =============================================================================
 *
 * Não escondido por CSS. Não desabilitado. **Não renderizado.**
 *
 * A escola tem uma filial hoje. Um recurso criado para uma segunda
 * hipotética não pode acrescentar um elemento à tela nem uma etapa à
 * operação diária — isso comprometeria a meta de três toques do RNF-02 e,
 * com ela, a adoção pelo dono.
 *
 * A decisão de renderizar vem do servidor, via `requiresBranchSelection`.
 * =============================================================================
 */

import { useTransition } from 'react'
import { switchActiveBranchAction } from '@/lib/actions/branches'

interface BranchOption {
  readonly id: string
  readonly name: string
}

interface BranchSelectorProps {
  readonly branches: readonly BranchOption[]
  readonly activeBranchId: string
  /**
   * O cabeçalho mobile e a faixa superior de desktop renderizam este
   * componente em paralelo (um por breakpoint, escondido via CSS) — não
   * condicionalmente por JS. Cada instância precisa de um testid próprio
   * para que Playwright em modo estrito não encontre duas ao mesmo tempo.
   */
  readonly 'data-testid'?: string
}

export function BranchSelector({
  branches,
  activeBranchId,
  'data-testid': testId = 'branch-selector-select',
}: BranchSelectorProps) {
  const [isPending, startTransition] = useTransition()

  // Segunda barreira, além da decisão do servidor. Redundante de propósito:
  // se algum dia alguém renderizar este componente sem checar, a regra
  // continua valendo.
  if (branches.length <= 1) return null

  function handleChange(branchId: string) {
    const formData = new FormData()
    formData.set('branchId', branchId)
    startTransition(async () => {
      await switchActiveBranchAction(formData)
    })
  }

  return (
    <label className="flex items-center gap-tight text-sm">
      <span className="sr-only">Unidade ativa</span>
      <select
        value={activeBranchId}
        onChange={(event) => handleChange(event.target.value)}
        disabled={isPending}
        className="min-h-touch rounded-full border border-border-strong bg-surface px-5 text-on-surface"
        data-testid={testId}
      >
        {branches.map((branch) => (
          <option key={branch.id} value={branch.id}>
            {branch.name}
          </option>
        ))}
      </select>
    </label>
  )
}
