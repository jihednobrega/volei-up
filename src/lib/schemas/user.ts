import { z } from 'zod'
import { emailField, nameField, newPasswordField } from './auth'

/** Cadastro de professor pelo dono (RF-03). */
export const createTeacherSchema = z.object({
  name: nameField,
  email: emailField,
  initialPassword: newPasswordField,
  /** RN-50: ao menos um vínculo de filial é obrigatório. */
  branchIds: z
    .array(z.string().min(1))
    .min(1, 'Selecione pelo menos uma unidade.'),
})

export const updateUserSchema = z.object({
  name: nameField,
  email: emailField,
})

export const resetPasswordSchema = z.object({
  userId: z.string().min(1),
  temporaryPassword: newPasswordField,
})

export const setUserBranchesSchema = z.object({
  userId: z.string().min(1),
  branchIds: z
    .array(z.string().min(1))
    .min(1, 'Selecione pelo menos uma unidade.'),
})

export const toggleUserActiveSchema = z.object({
  userId: z.string().min(1),
  active: z.boolean(),
})

export type CreateTeacherInput = z.infer<typeof createTeacherSchema>
export type UpdateUserInput = z.infer<typeof updateUserSchema>
