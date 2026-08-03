import { z } from 'zod'

/**
 * Texto da cobrança — RN-153, RN-154.
 *
 * ⚠️ **Não há validação de marcadores.** Um texto com `{Aluno}` ou `{nome}` é
 * aceito, e o marcador desconhecido fica literal na mensagem.
 *
 * A alternativa seria recusar, transformando um campo livre num formulário com
 * regras que o dono precisaria aprender — para evitar um erro que ele corrige
 * sozinho na primeira vez que olhar a pré-visualização.
 *
 * O que **é** validado: que existe texto. Um texto vazio produziria mensagem
 * em branco no WhatsApp da família.
 */
export const billingTemplateSchema = z.object({
  body: z
    .string()
    .trim()
    .min(10, 'A mensagem está curta demais.')
    .max(1000, 'A mensagem está longa demais para uma cobrança.'),
})

/** Período de relatório. */
export const reportPeriodSchema = z
  .object({
    from: z.coerce.date({ required_error: 'Informe a data inicial.' }),
    to: z.coerce.date({ required_error: 'Informe a data final.' }),
  })
  .transform((data) =>
    // Intervalo invertido é corrigido em silêncio (cenário de erro do design):
    // o dono errou a ordem, não os valores, e recusar seria pedir que ele
    // repita a digitação para descobrir o óbvio.
    data.from.getTime() <= data.to.getTime()
      ? data
      : { from: data.to, to: data.from },
  )

export const billingLinkSchema = z.object({
  enrollmentId: z.string().min(1),
  referenceMonth: z.coerce.date({ required_error: 'Informe o mês de referência.' }),
})

export type BillingTemplateInput = z.infer<typeof billingTemplateSchema>
