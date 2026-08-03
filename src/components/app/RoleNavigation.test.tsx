import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RoleNavigation } from './RoleNavigation'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}))

/**
 * Navegação por perfil — US-19.
 *
 * ⚠️ Estes testes verificam **conveniência**, não segurança.
 *
 * Esconder um item de menu não impede ninguém de digitar a rota. A proteção
 * real está nas guardas dentro de cada ação (RN-17) e na projeção das
 * consultas (INV-06), e é verificada em outro lugar.
 *
 * Registrar isso importa: sem essa distinção, alguém poderia concluir que a
 * navegação é a fronteira de acesso e relaxar as guardas.
 */

describe('RoleNavigation', () => {
  it('mostra ao dono todos os itens', () => {
    render(<RoleNavigation role="OWNER" />)

    expect(screen.getByTestId('nav-home-link')).toBeInTheDocument()
    expect(screen.getByTestId('nav-users-link')).toBeInTheDocument()
    expect(screen.getByTestId('nav-branches-link')).toBeInTheDocument()
  })

  it('não oferece ao professor caminhos que ele não pode percorrer', () => {
    render(<RoleNavigation role="TEACHER" />)

    expect(screen.getByTestId('nav-home-link')).toBeInTheDocument()
    expect(screen.queryByTestId('nav-users-link')).toBeNull()
    expect(screen.queryByTestId('nav-branches-link')).toBeNull()
  })

  it('marca a rota corrente para leitor de tela', () => {
    render(<RoleNavigation role="OWNER" />)
    expect(screen.getByTestId('nav-home-link')).toHaveAttribute('aria-current', 'page')
  })

  it('tem rótulo de região identificável', () => {
    render(<RoleNavigation role="TEACHER" />)
    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument()
  })
})
