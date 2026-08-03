import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BranchSelector } from './BranchSelector'

// A ação de servidor não pode ser importada de verdade num teste de
// componente: ela depende de cookies e sessão.
vi.mock('@/lib/actions/branches', () => ({
  switchActiveBranchAction: vi.fn(async () => ({ ok: true, data: undefined })),
}))

/**
 * RN-47 e RF-58 — a regra que protege a adoção.
 *
 * A escola tem uma filial hoje. Um recurso criado para uma segunda
 * hipotética não pode acrescentar elemento à tela nem etapa à operação
 * diária — isso comprometeria a meta de três toques do RNF-02.
 *
 * Este teste existe porque "esconder com CSS" e "não renderizar" parecem
 * equivalentes numa revisão apressada, e não são: um elemento escondido
 * continua no HTML, continua sendo lido por leitor de tela e continua
 * alcançável por teclado.
 */

const oneBranch = [{ id: 'b1', name: 'Unidade Principal' }]
const twoBranches = [
  { id: 'b1', name: 'Unidade Centro' },
  { id: 'b2', name: 'Unidade Norte' },
]

describe('BranchSelector', () => {
  it('não renderiza nada com uma única filial', () => {
    const { container } = render(<BranchSelector branches={oneBranch} activeBranchId="b1" />)

    // Ausência do DOM, não `display: none`.
    expect(container).toBeEmptyDOMElement()
    expect(screen.queryByTestId('branch-selector-select')).toBeNull()
  })

  it('não renderiza nada sem filial alguma', () => {
    const { container } = render(<BranchSelector branches={[]} activeBranchId="" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renderiza com duas ou mais filiais', () => {
    render(<BranchSelector branches={twoBranches} activeBranchId="b1" />)
    expect(screen.getByTestId('branch-selector-select')).toBeInTheDocument()
  })

  it('lista todas as filiais disponíveis', () => {
    render(<BranchSelector branches={twoBranches} activeBranchId="b1" />)

    expect(screen.getByRole('option', { name: 'Unidade Centro' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Unidade Norte' })).toBeInTheDocument()
  })

  it('marca a filial ativa como selecionada', () => {
    render(<BranchSelector branches={twoBranches} activeBranchId="b2" />)

    const select = screen.getByTestId('branch-selector-select') as HTMLSelectElement
    expect(select.value).toBe('b2')
  })

  it('tem rótulo acessível, ainda que visualmente oculto', () => {
    render(<BranchSelector branches={twoBranches} activeBranchId="b1" />)
    expect(screen.getByLabelText('Unidade ativa')).toBeInTheDocument()
  })
})
