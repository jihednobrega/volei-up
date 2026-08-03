import { z } from 'zod'
import { MAX_CLASS_DAYS, MIN_CLASS_DAYS } from '../domain/class'

const weekdayEnum = z.enum([
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
])

export const classSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'O nome da turma precisa ter pelo menos 2 caracteres.')
    .max(60, 'Nome longo demais.'),
  level: z.string().trim().max(40).optional(),
  schedule: z
    .string()
    .trim()
    .min(2, 'Informe o horário da turma.')
    .max(40, 'Horário longo demais.'),
  /** Q8=A: o professor é opcional. */
  teacherId: z.string().min(1).optional(),
  days: z
    .array(weekdayEnum)
    .min(MIN_CLASS_DAYS, 'Selecione ao menos um dia de treino.')
    .max(MAX_CLASS_DAYS, 'Uma turma tem no máximo 7 dias.')
    .refine((days) => new Set(days).size === days.length, {
      message: 'Cada dia pode ser selecionado uma única vez.',
    }),
})

/**
 * Tabela de preços — RN-69 a RN-72.
 *
 * ⚠️ Nenhuma proporcionalidade é validada. O valor de 2 dias pode ser menor
 * que o dobro do de 1 dia, e costuma ser (RN-70). Validar proporcionalidade
 * impediria a política de preços que a escola de fato pratica.
 */
export const priceTableSchema = z.object({
  classId: z.string().min(1),
  tiers: z
    .array(
      z.object({
        dayCount: z.coerce.number().int().min(1).max(MAX_CLASS_DAYS),
        /** Em centavos, já convertido pela camada de ação (INV-04). */
        amount: z.coerce.number().int().min(0, 'O valor não pode ser negativo.'),
      }),
    )
    .min(1, 'Defina ao menos um valor.'),
})

export const toggleClassActiveSchema = z.object({
  classId: z.string().min(1),
  active: z.boolean(),
})

export type ClassFormInput = z.infer<typeof classSchema>
