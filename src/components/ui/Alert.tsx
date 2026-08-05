import type { ReactNode } from 'react'

/**
 * =============================================================================
 * MENSAGEM DE ESTADO — erro, aviso, sucesso, informação
 * =============================================================================
 *
 * Substitui ~27 reimplementações espalhadas por treze arquivos, que existiam
 * em **duas variantes visuais divergentes**:
 *
 *   • na maioria: `role="alert"` + texto vermelho, sem fundo
 *   • no login e na troca de senha: texto vermelho sobre fundo CORAL claro
 *
 * ⚠️ A segunda contrariava uma regra declarada do projeto.
 *
 * O `globals.css` reserva o coral à marca e usa vermelho próprio para erro,
 * justamente para que "destaque" e "algo deu errado" não se confundam. Erro
 * sobre fundo coral usava a cor de marca para sinalizar falha — exatamente o
 * que a regra proíbe. Agora erro tem superfície própria.
 *
 * ⚠️ `role` muda conforme o tom, e isso não é detalhe.
 *
 * `alert` interrompe o leitor de tela para anunciar de imediato; `status`
 * espera a pausa. Erro e aviso justificam interrupção — a pessoa precisa saber
 * antes de continuar. Sucesso e informação não: interromper para dizer
 * "salvo com sucesso" atrapalha quem já seguiu adiante.
 * =============================================================================
 */

type Tone = 'danger' | 'warning' | 'success' | 'info'

const TONE_CLASSES: Record<Tone, string> = {
  danger: 'border-danger/20 bg-danger-surface text-danger',
  warning: 'border-warning/20 bg-warning-surface text-warning',
  success: 'border-success/20 bg-success-surface text-success',
  info: 'border-border bg-info-surface text-on-surface',
}

/** Erro e aviso interrompem; sucesso e informação esperam a pausa. */
const TONE_ROLE: Record<Tone, 'alert' | 'status'> = {
  danger: 'alert',
  warning: 'alert',
  success: 'status',
  info: 'status',
}

interface AlertProps {
  readonly tone?: Tone
  readonly children: ReactNode
  readonly className?: string
  readonly 'data-testid': string
}

export function Alert({
  tone = 'danger',
  children,
  className = '',
  'data-testid': testId,
}: AlertProps) {
  return (
    <p
      role={TONE_ROLE[tone]}
      data-testid={testId}
      className={[
        'rounded-control border px-3 py-2 text-sm font-medium',
        TONE_CLASSES[tone],
        className,
      ].join(' ')}
    >
      {children}
    </p>
  )
}
