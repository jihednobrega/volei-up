/**
 * Validação de entrada — SECURITY-05, RNF-11.
 *
 * Toda entrada do usuário é validada **no servidor**. A validação no cliente
 * existe apenas para retorno imediato; a do servidor é a que decide.
 *
 * As mensagens são em português (RNF-49) e dizem o que fazer, não apenas o
 * que houve (NFR-50) — o operador tem pouca familiaridade técnica.
 */

import { z } from 'zod'
import { MIN_PASSWORD_LENGTH } from '../domain/password'

/** Limites de comprimento exigidos pelo SECURITY-05. */
const MAX_EMAIL_LENGTH = 254
const MAX_PASSWORD_LENGTH = 200
const MAX_NAME_LENGTH = 120

export const emailField = z
  .string({ required_error: 'Informe o e-mail.' })
  .trim()
  .min(1, 'Informe o e-mail.')
  .max(MAX_EMAIL_LENGTH, 'E-mail longo demais.')
  .email('E-mail em formato inválido.')
  .transform((value) => value.toLowerCase())

export const passwordField = z
  .string({ required_error: 'Informe a senha.' })
  .min(1, 'Informe a senha.')
  .max(MAX_PASSWORD_LENGTH, 'Senha longa demais.')

export const newPasswordField = z
  .string({ required_error: 'Informe a nova senha.' })
  .min(MIN_PASSWORD_LENGTH, `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`)
  .max(MAX_PASSWORD_LENGTH, 'Senha longa demais.')

export const nameField = z
  .string({ required_error: 'Informe o nome.' })
  .trim()
  .min(3, 'O nome precisa ter pelo menos 3 caracteres.')
  .max(MAX_NAME_LENGTH, 'Nome longo demais.')

export const signInSchema = z.object({
  email: emailField,
  password: passwordField,
})

export const changePasswordSchema = z
  .object({
    currentPassword: passwordField,
    newPassword: newPasswordField,
    confirmation: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmation, {
    message: 'A confirmação não confere com a nova senha.',
    path: ['confirmation'],
  })

export type SignInInput = z.infer<typeof signInSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
