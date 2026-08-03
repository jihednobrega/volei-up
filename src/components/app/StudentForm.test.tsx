import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { StudentForm } from './StudentForm'

/**
 * =============================================================================
 * RN-56, RN-57 — O BLOCO DO RESPONSÁVEL APARECE, NÃO RECLAMA
 * =============================================================================
 *
 * ⚠️ Estes testes verificam a **conveniência de digitação**, não a regra.
 *
 * A regra vive no `studentSchema` e é reavaliada no servidor. Se um dia esta
 * interface deixar de esconder o bloco, o cadastro de menor sem responsável
 * continuará sendo recusado — apenas mais tarde e com mais frustração.
 *
 * A fronteira exata da virada dos 18 anos é testada em `domain/student.test.ts`,
 * onde a data de referência é injetada. Aqui usamos datas bem longe da
 * fronteira: testar a virada por aqui seria testar o relógio da máquina.
 * =============================================================================
 */

function yearsAgo(years: number): string {
  const now = new Date()
  const date = new Date(now.getFullYear() - years, now.getMonth(), now.getDate())
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

const base = {
  isPending: false,
  submitLabel: 'Cadastrar',
  'data-testid': 'student-form',
} as const

describe('StudentForm', () => {
  it('não pede responsável antes de saber a idade', () => {
    render(<StudentForm {...base} />)

    expect(screen.queryByTestId('student-form-guardian-fieldset')).toBeNull()
  })

  it('revela o bloco do responsável para menor de idade', async () => {
    const user = userEvent.setup()
    render(<StudentForm {...base} />)

    await user.type(screen.getByTestId('student-form-birthdate-input'), yearsAgo(12))

    expect(screen.getByTestId('student-form-guardian-fieldset')).toBeInTheDocument()
    expect(screen.getByTestId('student-form-guardian-cpf-input')).toBeInTheDocument()
  })

  it('não pede responsável para aluno adulto', async () => {
    const user = userEvent.setup()
    render(<StudentForm {...base} />)

    await user.type(screen.getByTestId('student-form-birthdate-input'), yearsAgo(30))

    // Ausência do DOM: os campos não ficam escondidos esperando envio.
    expect(screen.queryByTestId('student-form-guardian-fieldset')).toBeNull()
    expect(screen.queryByTestId('student-form-guardian-cpf-input')).toBeNull()
  })

  it('esconde o bloco ao corrigir a data para uma de adulto', async () => {
    const user = userEvent.setup()
    render(<StudentForm {...base} />)

    const birthDate = screen.getByTestId('student-form-birthdate-input')

    await user.type(birthDate, yearsAgo(12))
    expect(screen.getByTestId('student-form-guardian-fieldset')).toBeInTheDocument()

    await user.clear(birthDate)
    await user.type(birthDate, yearsAgo(30))
    expect(screen.queryByTestId('student-form-guardian-fieldset')).toBeNull()
  })

  it('mostra a idade calculada como conferência', async () => {
    const user = userEvent.setup()
    render(<StudentForm {...base} />)

    await user.type(screen.getByTestId('student-form-birthdate-input'), yearsAgo(12))

    expect(screen.getByText('12 anos')).toBeInTheDocument()
  })

  it('exibe o CPF do responsável com máscara ao editar', () => {
    render(
      <StudentForm
        {...base}
        submitLabel="Salvar"
        student={{
          id: 's1',
          name: 'Joãozinho',
          birthDate: new Date('2014-04-15T12:00:00.000Z'),
          phone: null,
          guardianName: 'Maria',
          guardianPhone: '11988887777',
          // Armazenado só com dígitos (RN-58); a leitura é que ganha pontos.
          guardianCpf: '52998224725',
          active: true,
        }}
      />,
    )

    expect(screen.getByTestId('student-form-guardian-cpf-input')).toHaveValue('529.982.247-25')
  })

  it('preserva a data de nascimento sem recuar um dia por fuso', () => {
    render(
      <StudentForm
        {...base}
        student={{
          id: 's1',
          name: 'Joãozinho',
          birthDate: new Date('2014-04-15T00:00:00.000Z'),
          phone: null,
          guardianName: null,
          guardianPhone: null,
          guardianCpf: null,
          active: true,
        }}
      />,
    )

    // Meia-noite UTC em fuso negativo cairia em 14/04 se lida em hora local.
    expect(screen.getByTestId('student-form-birthdate-input')).toHaveValue('2014-04-15')
  })

  it('exibe o erro devolvido pela ação', () => {
    render(<StudentForm {...base} error="Aluno menor de 18 anos exige o CPF do responsável." />)

    expect(screen.getByTestId('student-form-error')).toHaveTextContent('CPF do responsável')
  })
})
