/**
 * =============================================================================
 * VARIANTES COMPARTILHADAS DE BOTÃO
 * =============================================================================
 *
 * Extraídas para cá porque `Button` e `LinkButton` **precisam** ser idênticos
 * na aparência. Antes de existirem juntos, "Abrir WhatsApp" era um `<a>`
 * estilizado à mão ao lado de um `<Button>` de verdade — dois componentes
 * diferentes no mesmo par de ações, com hover divergente.
 *
 * ⚠️ A variante `accent` usa **texto marinho sobre coral**, nunca branco.
 *
 *   coral sobre marinho .... 5,5:1  ✅ AA
 *   branco sobre coral ..... 2,8:1  ❌ reprova
 *
 * ⚠️ Hover SEMPRE escurece.
 *
 * Antes havia as duas convenções no mesmo produto: `hover:bg-accent-300`
 * clareava no botão do kit, `hover:bg-accent-500` escurecia no botão da tela
 * de erro. Convenções invertidas entre si ensinam o usuário duas vezes e o
 * confundem uma. Escurecer é o padrão adotado.
 * =============================================================================
 */

export type ButtonVariant = 'primary' | 'accent' | 'ghost' | 'ghost-inverse' | 'danger'

export const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-brand-600',
  // Texto marinho sobre coral. Não trocar por branco.
  accent: 'bg-accent text-on-accent hover:bg-accent-500',
  ghost: 'border border-border-strong bg-transparent text-brand-700 hover:bg-surface-muted',
  // `ghost`, mas para fundo marinho (cabeçalho mobile) — `ghost` normal fica
  // invisível ali: texto e borda marinhos sobre fundo marinho.
  'ghost-inverse': 'border border-brand-200 bg-transparent text-on-primary hover:bg-brand-600',
  danger: 'bg-danger text-on-danger hover:opacity-90',
}

/**
 * Base compartilhada. `min-h-touch` garante o alvo de 44px do NFR-47.
 */
export const BUTTON_BASE =
  'min-h-touch inline-flex items-center justify-center gap-tight rounded-full px-5 font-medium transition-colors'

/**
 * ⚠️ Desabilitado NÃO usa `opacity-50`.
 *
 * O botão de submissão fica desabilitado durante **toda** a operação
 * (`isPending`) em mais de vinte formulários — é estado frequente, não
 * excepcional. Texto branco a 50% sobre o primário cai para ~3,9:1 e fica
 * ilegível justamente quando a pessoa está esperando e olhando para ele.
 *
 * Par de cor dedicado: ~7:1, legível, e ainda assim claramente inativo.
 */
export const BUTTON_DISABLED =
  'disabled:cursor-not-allowed disabled:border-transparent disabled:bg-neutral-50 disabled:text-neutral-600 disabled:hover:bg-neutral-50'
