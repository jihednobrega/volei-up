import { z } from 'zod'

/**
 * Despesa — RN-122 a RN-132.
 *
 * Bem mais simples que o de pagamento, e isso é fiel ao negócio: não há tipo
 * condicional, não há vigência, não há terceiro a quem prestar contas.
 */

export const expenseSchema = z.object({
  categoryId: z.string().min(1, 'Escolha uma categoria.'),
  description: z
    .string()
    .trim()
    .min(2, 'Descreva a despesa.')
    .max(200, 'Descrição longa demais.'),
  /** Em centavos, convertido pela ação. Mesmas regras do pagamento. */
  amount: z.coerce
    .number({ invalid_type_error: 'Informe o valor da despesa.' })
    .int()
    .min(0, 'O valor não pode ser negativo.'),
  spentAt: z.coerce.date({ required_error: 'Informe a data da despesa.' }),
  note: z.string().trim().max(500, 'Observação longa demais.').optional(),
})

export const expenseCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'O nome da categoria é curto demais.')
    .max(60, 'O nome da categoria é longo demais.'),
})

export const toggleCategorySchema = z.object({
  categoryId: z.string().min(1),
  active: z.boolean(),
})

export type ExpenseFormInput = z.infer<typeof expenseSchema>
