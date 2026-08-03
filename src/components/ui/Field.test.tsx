import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Field } from './Field'

/**
 * Campo de formulário — NFR-48, RNF-05.
 *
 * O que se verifica aqui não é aparência: é que a mensagem de erro chega a
 * quem usa leitor de tela, e que o rótulo existe como elemento próprio.
 *
 * O rótulo visível importa especialmente neste projeto: o dono opera de pé,
 * na quadra, com sol na tela. Texto de exemplo dentro do campo some ao
 * digitar e tem contraste ruim.
 */

describe('Field', () => {
  it('associa o rótulo ao campo', () => {
    render(<Field label="E-mail" name="email" data-testid="test-email-input" />)
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument()
  })

  it('renderiza o rótulo como elemento próprio, não como placeholder', () => {
    render(<Field label="Senha" name="password" data-testid="test-password-input" />)

    // O rótulo precisa existir no DOM mesmo com o campo preenchido.
    expect(screen.getByText('Senha')).toBeInTheDocument()
  })

  it('marca o campo como inválido quando há erro', () => {
    render(
      <Field
        label="E-mail"
        name="email"
        error="E-mail em formato inválido."
        data-testid="test-email-input"
      />,
    )

    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
  })

  it('anuncia o erro para leitor de tela', () => {
    render(
      <Field
        label="E-mail"
        name="email"
        error="E-mail em formato inválido."
        data-testid="test-email-input"
      />,
    )

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('E-mail em formato inválido.')
  })

  it('vincula o erro ao campo por aria-describedby', () => {
    // Sem esse vínculo, o leitor de tela anuncia o campo sem dizer o que
    // está errado — o usuário sabe que falhou e não sabe por quê.
    render(
      <Field
        label="E-mail"
        name="email"
        error="E-mail em formato inválido."
        data-testid="test-email-input"
      />,
    )

    const input = screen.getByLabelText('E-mail')
    const describedBy = input.getAttribute('aria-describedby')

    expect(describedBy).not.toBeNull()
    expect(document.getElementById(describedBy as string)).toHaveTextContent(
      'E-mail em formato inválido.',
    )
  })

  it('vincula também a dica, quando existe', () => {
    render(
      <Field
        label="Nova senha"
        name="newPassword"
        hint="Pelo menos 8 caracteres."
        data-testid="test-password-input"
      />,
    )

    const input = screen.getByLabelText('Nova senha')
    const describedBy = input.getAttribute('aria-describedby')

    expect(document.getElementById(describedBy as string)).toHaveTextContent(
      'Pelo menos 8 caracteres.',
    )
  })

  it('não marca como inválido quando não há erro', () => {
    render(<Field label="Nome" name="name" data-testid="test-name-input" />)
    expect(screen.getByLabelText('Nome')).toHaveAttribute('aria-invalid', 'false')
  })
})
