import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fc from 'fast-check'

import { WeekdayPicker } from './WeekdayPicker'
import { WEEKDAY_ORDER } from '@/lib/weekday-labels'
import { classDays } from '@/lib/domain/generators'

/**
 * =============================================================================
 * INV-01 — O DIA QUE A TURMA NÃO OFERECE NÃO EXISTE NA TELA
 * =============================================================================
 *
 * Este arquivo protege uma decisão que parece cosmética e não é.
 *
 * Uma revisão futura pode achar mais "informativo" renderizar todos os dias e
 * desabilitar os que a turma não oferece. Os testes abaixo falham se isso
 * acontecer — e falham dizendo por quê.
 *
 * O que se perde com o dia desabilitado:
 *   • ele continua no HTML, e leitor de tela continua anunciando
 *   • ele comunica "existe, mas você não pode", e convida a procurar como
 *     habilitar
 *   • a interface passa a **recusar** o erro em vez de **impedir** o erro
 * =============================================================================
 */

describe('WeekdayPicker', () => {
  it('renderiza apenas os dias oferecidos pela turma', () => {
    render(
      <WeekdayPicker
        name="days"
        legend="Dias de treino"
        available={['TUESDAY', 'THURSDAY']}
        data-testid="picker"
      />,
    )

    expect(screen.getByTestId('picker-option-TUESDAY')).toBeInTheDocument()
    expect(screen.getByTestId('picker-option-THURSDAY')).toBeInTheDocument()

    // Ausência do DOM, não desabilitado.
    expect(screen.queryByTestId('picker-option-MONDAY')).toBeNull()
    expect(screen.queryByTestId('picker-option-FRIDAY')).toBeNull()
  })

  it('não renderiza dia indisponível nem como controle desabilitado', () => {
    render(
      <WeekdayPicker
        name="days"
        legend="Dias de treino"
        available={['MONDAY']}
        data-testid="picker"
      />,
    )

    // Um controle desabilitado ainda apareceria nesta contagem.
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
  })

  it('mostra a semana inteira quando nenhum dia é restringido', () => {
    render(<WeekdayPicker name="days" legend="Dias de treino" data-testid="picker" />)

    expect(screen.getAllByRole('checkbox')).toHaveLength(WEEKDAY_ORDER.length)
  })

  it('marca os dias recebidos como valor inicial', () => {
    render(
      <WeekdayPicker
        name="days"
        legend="Dias de treino"
        available={['TUESDAY', 'THURSDAY']}
        defaultValue={['THURSDAY']}
        data-testid="picker"
      />,
    )

    expect(screen.getByTestId('picker-input-THURSDAY')).toBeChecked()
    expect(screen.getByTestId('picker-input-TUESDAY')).not.toBeChecked()
  })

  it('avisa a seleção ao alternar um dia', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <WeekdayPicker
        name="days"
        legend="Dias de treino"
        available={['TUESDAY', 'THURSDAY']}
        onChange={onChange}
        data-testid="picker"
      />,
    )

    await user.click(screen.getByTestId('picker-option-TUESDAY'))
    expect(onChange).toHaveBeenLastCalledWith(['TUESDAY'])

    await user.click(screen.getByTestId('picker-option-THURSDAY'))
    expect(onChange).toHaveBeenLastCalledWith(['TUESDAY', 'THURSDAY'])

    await user.click(screen.getByTestId('picker-option-TUESDAY'))
    expect(onChange).toHaveBeenLastCalledWith(['THURSDAY'])
  })

  it('mantém o controle acessível a teclado e leitor de tela', () => {
    render(
      <WeekdayPicker
        name="days"
        legend="Dias de treino"
        available={['TUESDAY']}
        data-testid="picker"
      />,
    )

    // `sr-only` esconde da vista, não da árvore de acessibilidade.
    expect(screen.getByRole('checkbox')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Dias de treino' })).toBeInTheDocument()
  })

  /**
   * PBT-02 — propriedade em vez de exemplos.
   *
   * Para **qualquer** conjunto de dias de turma, a tela contém exatamente
   * aqueles dias. Uma futura mudança que renderize um dia a mais falha aqui,
   * independentemente de qual dia seja.
   */
  it('propriedade: o que está na tela é exatamente o que a turma oferece', () => {
    fc.assert(
      fc.property(classDays(), (days) => {
        const { unmount } = render(
          <WeekdayPicker
            name="days"
            legend="Dias de treino"
            available={days}
            data-testid="picker"
          />,
        )

        try {
          expect(screen.getAllByRole('checkbox')).toHaveLength(days.length)

          for (const day of WEEKDAY_ORDER) {
            const rendered = screen.queryByTestId(`picker-option-${day}`) !== null
            expect(rendered).toBe(days.includes(day))
          }
        } finally {
          unmount()
        }
      }),
      { numRuns: 40 },
    )
  })
})
