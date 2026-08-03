import { z } from 'zod'

/**
 * Pagamento — RN-104 a RN-121.
 *
 * ⚠️ A obrigatoriedade do mês de referência é **condicional ao tipo**
 * (RN-108, RN-109), e por isso vive num `superRefine` em vez de campo
 * obrigatório fixo.
 *
 * A mensalidade cobre um mês; a taxa de matrícula cobre a entrada na escola.
 * Forçar um mês na taxa faria ela aparecer no cálculo de situação daquele mês,
 * **quitando uma mensalidade que ninguém pagou**.
 *
 * ⚠️ O que NÃO é validado aqui, e por quê:
 *   • mês já quitado (RN-118) — depende de consultar os pagamentos existentes
 *   • mês anterior à data de corte (RN-135) — depende de ler a data de corte
 *   • taxa já registrada (RN-114) — depende de consultar a matrícula
 *
 * Os três dependem do banco. O schema é puro sobre a entrada; as regras que
 * precisam de estado ficam na ação.
 */

export const paymentTypeEnum = z.enum(['MONTHLY_FEE', 'ENROLLMENT_FEE'])
export const paymentMethodEnum = z.enum(['PIX', 'CASH', 'CARD', 'TRANSFER'])

export const paymentSchema = z
  .object({
    enrollmentId: z.string().min(1, 'Selecione a matrícula.'),
    type: paymentTypeEnum,
    /**
     * Em centavos, convertido pela ação a partir do texto digitado.
     *
     * Zero é aceito: representa isenção registrada, e é diferente de mês sem
     * pagamento algum (RN-106). Negativo é recusado (RN-107).
     */
    amount: z.coerce
      .number({ invalid_type_error: 'Informe o valor recebido.' })
      .int()
      .min(0, 'O valor não pode ser negativo.'),
    /** Data em que o dinheiro entrou (Q7=A). */
    paidAt: z.coerce.date({ required_error: 'Informe a data do pagamento.' }),
    method: paymentMethodEnum,
    referenceMonth: z.coerce.date().optional(),
    note: z.string().trim().max(500, 'Observação longa demais.').optional(),
    /** Confirmação de lançamento em mês já quitado (RN-118). */
    confirmSettled: z.boolean().default(false),
    /** Confirmação de lançamento anterior à data de corte (RN-135). */
    confirmBeforeCutoff: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'MONTHLY_FEE' && data.referenceMonth === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['referenceMonth'],
        message: 'Informe o mês que esta mensalidade cobre.',
      })
    }

    // ⚠️ Recusa em vez de descartar em silêncio. Um mês informado numa taxa
    // significa que quem chamou entendeu errado o modelo — e descartar
    // esconderia o engano até ele aparecer no relatório.
    if (data.type === 'ENROLLMENT_FEE' && data.referenceMonth !== undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['referenceMonth'],
        message: 'A taxa de matrícula não se refere a um mês.',
      })
    }
  })

/**
 * Estorno — RN-120.
 *
 * O motivo é obrigatório e tem mínimo real de caracteres. "x" não responde,
 * seis meses depois, por que o pagamento foi estornado.
 */
export const reversePaymentSchema = z.object({
  paymentId: z.string().min(1),
  reason: z
    .string()
    .trim()
    .min(3, 'Explique o motivo do estorno.')
    .max(500, 'Motivo longo demais.'),
})

export type PaymentFormInput = z.infer<typeof paymentSchema>
