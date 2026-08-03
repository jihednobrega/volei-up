import { describe, expect, it } from 'vitest'
import * as fc from 'fast-check'
import { studentSchema } from './student'
import { classSchema, priceTableSchema } from './class'
import { enrollmentSchema } from './enrollment'
import { validCpf } from '../domain/generators'

/**
 * Validação de entrada da U2 — SECURITY-05.
 *
 * ⚠️ Nota sobre datas: `studentSchema` compara a data de nascimento com o
 * momento corrente para decidir se exige responsável. Isso o torna
 * dependente do relógio, e por isso os testes aqui usam datas **bem longe**
 * da virada dos 18 anos.
 *
 * A regra na virada exata é testada em `domain/student.test.ts`, onde a data
 * de referência é injetada — que é o lugar correto para verificá-la.
 */

const VALID_CPF = '52998224725'
const CHILD_BIRTH = '2015-03-10'
const ADULT_BIRTH = '1990-03-10'

describe('studentSchema', () => {
  it('aceita adulto sem dados de responsável', () => {
    const result = studentSchema.safeParse({
      name: 'Carla Souza',
      birthDate: ADULT_BIRTH,
    })
    expect(result.success).toBe(true)
  })

  it('aceita menor com responsável completo', () => {
    const result = studentSchema.safeParse({
      name: 'Joãozinho Silva',
      birthDate: CHILD_BIRTH,
      guardianName: 'Joana Silva',
      guardianPhone: '11987654321',
      guardianCpf: VALID_CPF,
    })
    expect(result.success).toBe(true)
  })

  it('recusa menor sem nenhum dado de responsável, apontando os três campos', () => {
    const result = studentSchema.safeParse({
      name: 'Joãozinho Silva',
      birthDate: CHILD_BIRTH,
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      const paths = result.error.issues.map((issue) => issue.path[0])
      expect(paths).toContain('guardianName')
      expect(paths).toContain('guardianPhone')
      expect(paths).toContain('guardianCpf')
    }
  })

  it('a mensagem diz qual dado falta', () => {
    // NFR-50: o operador tem pouca familiaridade técnica. "Dados inválidos"
    // não o ajuda a corrigir.
    const result = studentSchema.safeParse({
      name: 'Joãozinho Silva',
      birthDate: CHILD_BIRTH,
      guardianName: 'Joana Silva',
      guardianPhone: '11987654321',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues[0]?.message).toContain('CPF do responsável')
    }
  })

  it('recusa CPF de responsável inválido', () => {
    const result = studentSchema.safeParse({
      name: 'Joãozinho Silva',
      birthDate: CHILD_BIRTH,
      guardianName: 'Joana Silva',
      guardianPhone: '11987654321',
      guardianCpf: '11111111111',
    })
    expect(result.success).toBe(false)
  })

  it('normaliza o CPF para apenas dígitos', () => {
    const result = studentSchema.safeParse({
      name: 'Joãozinho Silva',
      birthDate: CHILD_BIRTH,
      guardianName: 'Joana Silva',
      guardianPhone: '(11) 98765-4321',
      guardianCpf: '529.982.247-25',
    })

    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.guardianCpf).toBe(VALID_CPF)
      expect(result.data.guardianPhone).toBe('11987654321')
    }
  })

  it('recusa telefone com quantidade de dígitos inválida', () => {
    const result = studentSchema.safeParse({
      name: 'Carla Souza',
      birthDate: ADULT_BIRTH,
      phone: '123',
    })
    expect(result.success).toBe(false)
  })
})

describe('classSchema', () => {
  it('aceita turma sem professor', () => {
    // Q8=A: o dono cadastra turmas antes de cadastrar professores.
    const result = classSchema.safeParse({
      name: 'Intermediária',
      schedule: '19h às 20h30',
      days: ['TUESDAY', 'THURSDAY'],
    })
    expect(result.success).toBe(true)
  })

  it('recusa turma sem nenhum dia', () => {
    const result = classSchema.safeParse({
      name: 'Intermediária',
      schedule: '19h às 20h30',
      days: [],
    })
    expect(result.success).toBe(false)
  })

  it('recusa dia repetido', () => {
    const result = classSchema.safeParse({
      name: 'Intermediária',
      schedule: '19h às 20h30',
      days: ['TUESDAY', 'TUESDAY'],
    })
    expect(result.success).toBe(false)
  })

  it('aceita turma com sete dias', () => {
    const result = classSchema.safeParse({
      name: 'Intensivo',
      schedule: '07h às 08h',
      days: [
        'MONDAY',
        'TUESDAY',
        'WEDNESDAY',
        'THURSDAY',
        'FRIDAY',
        'SATURDAY',
        'SUNDAY',
      ],
    })
    expect(result.success).toBe(true)
  })
})

describe('priceTableSchema', () => {
  it('aceita valores sem proporcionalidade', () => {
    // ⚠️ 2 dias custando menos que o dobro de 1 dia é a política real das
    // escolas. Validar proporcionalidade impediria o negócio.
    const result = priceTableSchema.safeParse({
      classId: 'c1',
      tiers: [
        { dayCount: 1, amount: 15_000 },
        { dayCount: 2, amount: 25_000 },
      ],
    })
    expect(result.success).toBe(true)
  })

  it('aceita valor zero, que significa isenção pela turma', () => {
    const result = priceTableSchema.safeParse({
      classId: 'c1',
      tiers: [{ dayCount: 1, amount: 0 }],
    })
    expect(result.success).toBe(true)
  })

  it('recusa valor negativo', () => {
    const result = priceTableSchema.safeParse({
      classId: 'c1',
      tiers: [{ dayCount: 1, amount: -100 }],
    })
    expect(result.success).toBe(false)
  })
})

describe('enrollmentSchema', () => {
  const base = {
    studentId: 's1',
    classId: 'c1',
    days: ['TUESDAY'],
    monthlyAmount: 15_000,
    dueDay: 10,
    startedAt: '2026-03-01',
  }

  it('aceita matrícula válida', () => {
    expect(enrollmentSchema.safeParse(base).success).toBe(true)
  })

  it('recusa matrícula sem dia', () => {
    expect(enrollmentSchema.safeParse({ ...base, days: [] }).success).toBe(false)
  })

  it('recusa dia repetido', () => {
    expect(
      enrollmentSchema.safeParse({ ...base, days: ['TUESDAY', 'TUESDAY'] }).success,
    ).toBe(false)
  })

  it('recusa dia de vencimento fora da faixa', () => {
    expect(enrollmentSchema.safeParse({ ...base, dueDay: 0 }).success).toBe(false)
    expect(enrollmentSchema.safeParse({ ...base, dueDay: 32 }).success).toBe(false)
  })

  it('aceita vencimento no dia 31', () => {
    // Resolvido para o último dia do mês quando não existir (RN-45).
    expect(enrollmentSchema.safeParse({ ...base, dueDay: 31 }).success).toBe(true)
  })

  it('aceita valor zero, que significa isenção', () => {
    expect(enrollmentSchema.safeParse({ ...base, monthlyAmount: 0 }).success).toBe(true)
  })

  it('recusa valor negativo', () => {
    expect(enrollmentSchema.safeParse({ ...base, monthlyAmount: -1 }).success).toBe(false)
  })

  it('a confirmação de conflito vem falsa por padrão', () => {
    // RN-83: o aviso precisa acontecer antes de o dono poder confirmar.
    const result = enrollmentSchema.safeParse(base)
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.confirmScheduleConflict).toBe(false)
  })

  it('aceita data de início retroativa', () => {
    // Q6=B: o dono cadastra alunos que já treinam há meses.
    expect(
      enrollmentSchema.safeParse({ ...base, startedAt: '2024-01-15' }).success,
    ).toBe(true)
  })
})

describe('schemas U2 — propriedades (PBT-03)', () => {
  it('todo CPF válido é aceito no cadastro de menor', () => {
    fc.assert(
      fc.property(validCpf(), (cpf) => {
        const result = studentSchema.safeParse({
          name: 'Joãozinho Silva',
          birthDate: CHILD_BIRTH,
          guardianName: 'Joana Silva',
          guardianPhone: '11987654321',
          guardianCpf: cpf,
        })
        expect(result.success).toBe(true)
      }),
    )
  })

  it('adulto nunca tem dados de responsável exigidos', () => {
    fc.assert(
      fc.property(
        fc.date({
          min: new Date('1950-01-01T12:00:00Z'),
          max: new Date('2000-01-01T12:00:00Z'),
          noInvalidDate: true,
        }),
        (birth) => {
          const result = studentSchema.safeParse({
            name: 'Pessoa Adulta',
            birthDate: birth,
          })
          expect(result.success).toBe(true)
        },
      ),
    )
  })

  it('qualquer conjunto de dias com repetição é recusado', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(
          'MONDAY',
          'TUESDAY',
          'WEDNESDAY',
          'THURSDAY',
          'FRIDAY',
          'SATURDAY',
          'SUNDAY',
        ),
        (day) => {
          expect(
            enrollmentSchema.safeParse({
              studentId: 's1',
              classId: 'c1',
              days: [day, day],
              monthlyAmount: 1000,
              dueDay: 10,
              startedAt: '2026-03-01',
            }).success,
          ).toBe(false)
        },
      ),
    )
  })

  it('nenhum dia de vencimento fora de 1 a 31 é aceito', () => {
    fc.assert(
      fc.property(fc.integer({ min: -50, max: 100 }), (dueDay) => {
        const valid = dueDay >= 1 && dueDay <= 31
        expect(
          enrollmentSchema.safeParse({
            studentId: 's1',
            classId: 'c1',
            days: ['TUESDAY'],
            monthlyAmount: 1000,
            dueDay,
            startedAt: '2026-03-01',
          }).success,
        ).toBe(valid)
      }),
    )
  })

  it('nenhum valor negativo é aceito em matrícula', () => {
    fc.assert(
      fc.property(fc.integer({ min: -100_000, max: -1 }), (amount) => {
        expect(
          enrollmentSchema.safeParse({
            studentId: 's1',
            classId: 'c1',
            days: ['TUESDAY'],
            monthlyAmount: amount,
            dueDay: 10,
            startedAt: '2026-03-01',
          }).success,
        ).toBe(false)
      }),
    )
  })
})
