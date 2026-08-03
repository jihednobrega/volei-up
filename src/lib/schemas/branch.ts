import { z } from 'zod'

const MAX_BRANCH_NAME_LENGTH = 80

export const branchNameField = z
  .string({ required_error: 'Informe o nome da unidade.' })
  .trim()
  .min(2, 'O nome precisa ter pelo menos 2 caracteres.')
  .max(MAX_BRANCH_NAME_LENGTH, 'Nome longo demais.')

export const createBranchSchema = z.object({
  name: branchNameField,
})

export const updateBranchSchema = z.object({
  branchId: z.string().min(1),
  name: branchNameField,
})

export const toggleBranchActiveSchema = z.object({
  branchId: z.string().min(1),
  active: z.boolean(),
})

export const switchBranchSchema = z.object({
  branchId: z.string().min(1),
})

export type CreateBranchInput = z.infer<typeof createBranchSchema>
