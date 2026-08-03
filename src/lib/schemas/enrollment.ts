import { z } from 'zod'

const weekdayEnum = z.enum([
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
])

/**
 * Matrícula — RN-73 a RN-85.
 *
 * ⚠️ A validação de que os dias pertencem à turma (INV-01) **não acontece
 * aqui**. Ela depende de carregar a turma do banco, e o schema é puro sobre a
 * entrada. Fica na ação, logo após carregar a turma — e é a primeira
 * verificação feita.
 */
export const enrollmentSchema = z.object({
  studentId: z.string().min(1, 'Selecione o aluno.'),
  classId: z.string().min(1, 'Selecione a turma.'),
  days: z
    .array(weekdayEnum)
    .min(1, 'Selecione ao menos um dia de treino.')
    .refine((days) => new Set(days).size === days.length, {
      message: 'Cada dia pode ser selecionado uma única vez.',
    }),
  /** Em centavos, convertido pela ação a partir da entrada do usuário. */
  monthlyAmount: z.coerce
    .number()
    .int()
    .min(0, 'O valor não pode ser negativo.'),
  dueDay: z.coerce
    .number()
    .int()
    .min(1, 'O dia de vencimento vai de 1 a 31.')
    .max(31, 'O dia de vencimento vai de 1 a 31.'),
  /** Q6=B: informada pelo dono, podendo ser retroativa. */
  startedAt: z.coerce.date({ required_error: 'Informe a data de início.' }),
  /**
   * Confirmação explícita de conflito de horário (RN-83).
   *
   * O sistema **avisa e permite**. Este campo carrega a decisão do dono, que
   * sabe coisas que o sistema não sabe: treino extra, reposição, quadra
   * diferente.
   */
  confirmScheduleConflict: z.boolean().default(false),
})

export const changeEnrollmentDaysSchema = z.object({
  enrollmentId: z.string().min(1),
  days: z
    .array(weekdayEnum)
    .min(1, 'Selecione ao menos um dia de treino.')
    .refine((days) => new Set(days).size === days.length, {
      message: 'Cada dia pode ser selecionado uma única vez.',
    }),
})

export const changeEnrollmentAmountSchema = z.object({
  enrollmentId: z.string().min(1),
  amount: z.coerce.number().int().min(0, 'O valor não pode ser negativo.'),
})

export const endEnrollmentSchema = z.object({
  enrollmentId: z.string().min(1),
  endedAt: z.coerce.date({ required_error: 'Informe a data de encerramento.' }),
})

export type EnrollmentFormInput = z.infer<typeof enrollmentSchema>
