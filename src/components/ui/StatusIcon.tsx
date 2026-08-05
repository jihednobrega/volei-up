import {
  ArrowLeftRight,
  Banknote,
  Check,
  CircleDashed,
  CreditCard,
  Smartphone,
  TriangleAlert,
  Undo2,
} from 'lucide-react'

/**
 * =============================================================================
 * CONJUNTO FECHADO DE ÍCONES — 8, e não mais
 * =============================================================================
 *
 * `lucide-react` estava instalado com **zero importações** — dependência morta
 * desde o início do projeto. A decisão foi usá-lo com escopo estrito em vez de
 * removê-lo.
 *
 * ⚠️ O conjunto é fechado de propósito. São estes oito e mais nenhum:
 *
 *   quatro de ESTADO   pago · em aberto · pendência · estornado
 *   quatro de MÉTODO   dinheiro · PIX · cartão · transferência
 *
 * A restrição existe porque ícone é o vetor mais fácil de decoração entrar num
 * produto. Cada ícone novo parece inofensivo; vinte deles depois, a tela virou
 * pictograma e a leitura ficou mais lenta, não mais rápida. Este produto é
 * lido por quem está em pé na quadra — o texto continua sendo o canal
 * principal.
 *
 * ⚠️ NUNCA como único indicador — WCAG SC 1.4.1.
 *
 * Todo ícone daqui é `aria-hidden` e vive **ao lado do texto que já dizia a
 * mesma coisa**. Quem não distingue cor, quem usa leitor de tela e quem lê sob
 * sol forte recebem a mesma informação pelo texto. O ícone acelera o
 * reconhecimento de quem enxerga bem; não substitui nada.
 * =============================================================================
 */

export type PaymentState = 'settled' | 'open' | 'partial' | 'reversed'
export type PaymentMethod = 'CASH' | 'PIX' | 'CARD' | 'TRANSFER'

const STATE_ICONS = {
  settled: Check,
  open: CircleDashed,
  partial: TriangleAlert,
  reversed: Undo2,
} as const

const METHOD_ICONS = {
  CASH: Banknote,
  PIX: Smartphone,
  CARD: CreditCard,
  TRANSFER: ArrowLeftRight,
} as const

/** Ícone de estado de pagamento. Sempre acompanhado do texto correspondente. */
export function StateIcon({ state }: { readonly state: PaymentState }) {
  const Icon = STATE_ICONS[state]
  return <Icon aria-hidden className="size-4 shrink-0" strokeWidth={2} />
}

/** Ícone de forma de pagamento. Sempre acompanhado do rótulo. */
export function MethodIcon({ method }: { readonly method: string }) {
  const Icon = METHOD_ICONS[method as PaymentMethod]
  // Método desconhecido não ganha ícone genérico: fica sem, e o texto resolve.
  if (Icon === undefined) return null
  return <Icon aria-hidden className="size-4 shrink-0" strokeWidth={2} />
}
