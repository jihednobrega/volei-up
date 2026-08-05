import { formatBRL, type Cents } from '@/lib/domain/money'

/**
 * Toda cifra em tela passa por aqui — é o único lugar que decide a classe
 * `tabular-nums`, então nenhuma tela pode mais esquecê-la.
 */

type Tone = 'neutral' | 'positive' | 'negative' | 'pending'
type Size = 'body' | 'figure' | 'figure-xl'

// `neutral` deliberately sets no color class — it inherits from the
// ambient text color (body sets `--color-on-surface` as the base), so a
// muted or emphasized ancestor's color always wins without a specificity
// fight between two same-weight Tailwind utilities.
const TONE_CLASSES: Record<Tone, string> = {
  neutral: '',
  positive: 'text-success',
  negative: 'text-danger',
  pending: 'text-warning',
}

// `body` deliberately sets no size class — for the same reason as the
// neutral tone above: most call sites embed the amount inside a paragraph
// that already carries its own size (`text-sm`, default body text), and it
// must inherit that, not force 16px into a smaller sentence.
const SIZE_CLASSES: Record<Size, string> = {
  body: '',
  figure: 'text-figure font-medium',
  'figure-xl': 'text-figure-xl font-medium',
}

interface MoneyProps {
  readonly cents: Cents
  readonly tone?: Tone
  readonly size?: Size
  readonly className?: string
  readonly 'data-testid': string
}

export function Money({
  cents,
  tone = 'neutral',
  size = 'body',
  className = '',
  'data-testid': testId,
}: MoneyProps) {
  return (
    <span
      data-testid={testId}
      className={['tabular-nums', SIZE_CLASSES[size], TONE_CLASSES[tone], className].join(' ')}
    >
      {formatBRL(cents)}
    </span>
  )
}
