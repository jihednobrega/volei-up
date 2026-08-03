import { z } from 'zod'
import { nameField } from './auth'
import { isValidCpf, normalizeCpf } from '../domain/cpf'
import { requiresGuardian } from '../domain/student'

const MAX_PHONE_LENGTH = 20

/** Telefone brasileiro: 10 ou 11 dígitos, aceito com máscara. */
const phoneField = z
  .string()
  .max(MAX_PHONE_LENGTH, 'Telefone longo demais.')
  .transform((value) => value.replace(/\D/g, ''))
  .refine((digits) => digits.length === 10 || digits.length === 11, {
    message: 'Telefone inválido. Informe DDD e número.',
  })

/** CPF: aceito com ou sem máscara, armazenado apenas com dígitos (RN-58). */
const cpfField = z
  .string()
  .transform(normalizeCpf)
  .refine(isValidCpf, { message: 'CPF inválido. Confira os números.' })

/**
 * Cadastro de aluno — RN-56, RN-57.
 *
 * A obrigatoriedade dos dados de responsável é **condicional à idade**, e por
 * isso vive num `superRefine` em vez de campos obrigatórios fixos.
 *
 * As mensagens indicam **qual** dado falta, não apenas que algo falta — o
 * operador tem pouca familiaridade técnica (NFR-50).
 */
export const studentSchema = z
  .object({
    name: nameField,
    birthDate: z.coerce.date({ required_error: 'Informe a data de nascimento.' }),
    phone: phoneField.optional(),
    guardianName: z.string().trim().optional(),
    guardianPhone: phoneField.optional(),
    guardianCpf: cpfField.optional(),
  })
  .superRefine((data, ctx) => {
    // A data de referência é o momento do cadastro (RN-60): a menoridade não
    // é recalculada depois.
    if (!requiresGuardian(data.birthDate, new Date())) return

    if (data.guardianName === undefined || data.guardianName === '') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['guardianName'],
        message: 'Aluno menor de 18 anos exige o nome do responsável.',
      })
    }

    if (data.guardianPhone === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['guardianPhone'],
        message: 'Aluno menor de 18 anos exige o contato do responsável.',
      })
    }

    if (data.guardianCpf === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['guardianCpf'],
        message: 'Aluno menor de 18 anos exige o CPF do responsável.',
      })
    }
  })

export const deactivateStudentSchema = z.object({
  studentId: z.string().min(1),
  endedAt: z.coerce.date(),
})

export type StudentFormInput = z.infer<typeof studentSchema>
