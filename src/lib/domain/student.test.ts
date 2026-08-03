import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import {
  ADULT_AGE,
  ageOn,
  canBeDeleted,
  checkGuardian,
  guardianFieldLabel,
  isMinor,
  requiresGuardian,
} from './student'
import { birthDate, eighteenthBirthdayBoundary, validCpf } from './generators'

const VALID_CPF = '52998224725'

describe('student — exemplos', () => {
  it('calcula a idade completa', () => {
    expect(ageOn(new Date('2010-07-31T12:00:00Z'), new Date('2026-07-31T12:00:00Z'))).toBe(16)
  })

  it('desconta o aniversário ainda não ocorrido no ano', () => {
    // Sem esse desconto, quem faz 18 em dezembro seria tratado como adulto
    // já em janeiro — e o sistema deixaria de exigir responsável de um menor.
    expect(ageOn(new Date('2008-12-25T12:00:00Z'), new Date('2026-07-31T12:00:00Z'))).toBe(17)
  })

  it('identifica menor de idade', () => {
    expect(isMinor(new Date('2012-01-01T12:00:00Z'), new Date('2026-07-31T12:00:00Z'))).toBe(true)
  })

  it('identifica maior de idade', () => {
    expect(isMinor(new Date('2000-01-01T12:00:00Z'), new Date('2026-07-31T12:00:00Z'))).toBe(false)
  })

  it('exige responsável para menor', () => {
    expect(requiresGuardian(new Date('2012-01-01T12:00:00Z'), new Date('2026-07-31T12:00:00Z'))).toBe(
      true,
    )
  })

  it('não exige responsável para adulto', () => {
    const check = checkGuardian(
      new Date('2000-01-01T12:00:00Z'),
      new Date('2026-07-31T12:00:00Z'),
      {},
    )
    expect(check.ok).toBe(true)
  })

  it('indica quais dados de responsável faltam', () => {
    // A mensagem precisa dizer o que preencher, não apenas que algo falta.
    const check = checkGuardian(
      new Date('2012-01-01T12:00:00Z'),
      new Date('2026-07-31T12:00:00Z'),
      { name: 'Joana Silva' },
    )

    expect(check.ok).toBe(false)
    if (!check.ok && 'missing' in check) {
      expect(check.missing).toEqual(['phone', 'cpf'])
    }
  })

  it('recusa CPF de responsável inválido', () => {
    const check = checkGuardian(
      new Date('2012-01-01T12:00:00Z'),
      new Date('2026-07-31T12:00:00Z'),
      { name: 'Joana Silva', phone: '11987654321', cpf: '11111111111' },
    )

    expect(check.ok).toBe(false)
    if (!check.ok && 'invalidCpf' in check) {
      expect(check.invalidCpf).toBe(true)
    }
  })

  it('aceita responsável completo e válido', () => {
    const check = checkGuardian(
      new Date('2012-01-01T12:00:00Z'),
      new Date('2026-07-31T12:00:00Z'),
      { name: 'Joana Silva', phone: '11987654321', cpf: VALID_CPF },
    )
    expect(check.ok).toBe(true)
  })

  it('traduz o campo faltante para português', () => {
    expect(guardianFieldLabel('name')).toContain('nome')
    expect(guardianFieldLabel('phone')).toContain('contato')
    expect(guardianFieldLabel('cpf')).toContain('CPF')
  })

  it('impede exclusão de aluno com histórico financeiro', () => {
    // Excluí-lo apagaria os pagamentos dele de relatórios de meses já
    // fechados — um total conferido pelo cliente mudaria depois de conferido.
    expect(canBeDeleted(true)).toBe(false)
    expect(canBeDeleted(false)).toBe(true)
  })
})

describe('student — propriedades (PBT-03)', () => {
  it('a exigência de responsável muda exatamente na virada dos 18 anos', () => {
    // ⚠️ A propriedade mais importante deste módulo.
    //
    // Um gerador de datas aleatórias quase nunca cairia exatamente no
    // aniversário de 18 anos — que é o único ponto onde a regra pode quebrar.
    // O gerador constrói a data de referência a partir da de nascimento,
    // deslocada em −1, 0 e +1 dia.
    fc.assert(
      fc.property(eighteenthBirthdayBoundary(), ({ birthDate: birth, reference, offsetDays }) => {
        const minor = isMinor(birth, reference)

        if (offsetDays < 0) {
          // Véspera do aniversário: ainda menor.
          expect(minor).toBe(true)
        } else {
          // No aniversário e depois: já adulto.
          expect(minor).toBe(false)
        }
      }),
    )
  })

  it('no dia exato do aniversário de 18 anos a idade é 18', () => {
    fc.assert(
      fc.property(eighteenthBirthdayBoundary(), ({ birthDate: birth, reference, offsetDays }) => {
        if (offsetDays !== 0) return
        expect(ageOn(birth, reference)).toBe(ADULT_AGE)
      }),
    )
  })

  it('a idade nunca é negativa para data de nascimento no passado', () => {
    fc.assert(
      fc.property(birthDate(), (birth) => {
        const reference = new Date('2026-07-31T12:00:00Z')
        if (birth.getTime() > reference.getTime()) return
        expect(ageOn(birth, reference)).toBeGreaterThanOrEqual(0)
      }),
    )
  })

  it('menoridade e exigência de responsável são equivalentes', () => {
    fc.assert(
      fc.property(birthDate(), (birth) => {
        const reference = new Date('2026-07-31T12:00:00Z')
        expect(requiresGuardian(birth, reference)).toBe(isMinor(birth, reference))
      }),
    )
  })

  it('adulto nunca tem dados de responsável exigidos', () => {
    fc.assert(
      fc.property(birthDate(), (birth) => {
        const reference = new Date('2026-07-31T12:00:00Z')
        if (isMinor(birth, reference)) return
        expect(checkGuardian(birth, reference, {}).ok).toBe(true)
      }),
    )
  })

  it('menor com responsável completo e CPF válido é sempre aceito', () => {
    fc.assert(
      fc.property(validCpf(), (cpf) => {
        const check = checkGuardian(
          new Date('2015-01-01T12:00:00Z'),
          new Date('2026-07-31T12:00:00Z'),
          { name: 'Responsável', phone: '11987654321', cpf },
        )
        expect(check.ok).toBe(true)
      }),
    )
  })
})

describe('checkGuardian — combinações de campos faltantes', () => {
  const minor = new Date('2014-04-15T12:00:00.000Z')
  const reference = new Date('2026-04-15T12:00:00.000Z')

  it('acusa os três campos quando nada foi informado', () => {
    const result = checkGuardian(minor, reference, {})

    expect(result.ok).toBe(false)
    // A união distingue "faltam campos" de "CPF invalido": estreitar por
    // `in` documenta qual dos dois casos o teste espera.
    if (!result.ok && 'missing' in result) {
      expect(result.missing).toEqual(['name', 'phone', 'cpf'])
    }
  })

  it('acusa apenas o telefone quando só ele falta', () => {
    const result = checkGuardian(minor, reference, {
      name: 'Maria',
      cpf: '52998224725',
    })

    expect(result.ok).toBe(false)
    if (!result.ok && 'missing' in result) expect(result.missing).toEqual(['phone'])
  })

  it('trata espaço em branco como ausência', () => {
    // "   " no nome é campo não preenchido, não nome válido.
    const result = checkGuardian(minor, reference, {
      name: '   ',
      phone: '11988887777',
      cpf: '52998224725',
    })

    expect(result.ok).toBe(false)
    if (!result.ok && 'missing' in result) expect(result.missing).toEqual(['name'])
  })
})

