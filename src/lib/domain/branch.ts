/**
 * Núcleo de escopo por unidade — INV-08.
 *
 * Todo dado operacional pertence a exatamente uma filial, e nenhuma consulta
 * retorna dado fora das filiais do usuário autenticado.
 *
 * REGRA DE ADOÇÃO (RF-58, RN-47): com uma única filial, o conceito desaparece
 * por completo da interface. A escola tem uma filial hoje — um recurso criado
 * para uma segunda hipotética não pode degradar a operação real nem a meta de
 * três toques do RNF-02.
 *
 * Camada de domínio: funções puras, sem E/S.
 */

/**
 * Escopo de filial de uma operação.
 *
 * ⚠️ NÃO EXPORTA CONSTRUTOR PÚBLICO. A única forma de obter um `BranchScope`
 * é através das guardas de acesso em `lib/auth.ts`. Consequência prática:
 * uma consulta operacional sem escopo não compila, porque a assinatura o
 * exige e apenas a guarda o fornece.
 *
 * É a mesma técnica da allow list do professor — impossibilitar o erro em
 * vez de proibi-lo. Uma consulta nova escrita distraidamente na U3 não tem
 * como esquecer o filtro de filial.
 */
export interface BranchScope {
  /** Filiais às quais o usuário tem acesso. Nunca vazio. */
  readonly allowed: readonly string[]
  /** Filial ativa da sessão. Sempre pertence a `allowed`. */
  readonly active: string
  /** Marca nominal que impede a construção do tipo fora das guardas. */
  readonly __brand: 'BranchScope'
}

/** Verifica se o usuário alcança uma filial. */
export function canAccessBranch(
  allowedBranchIds: readonly string[],
  targetBranchId: string,
): boolean {
  return allowedBranchIds.includes(targetBranchId)
}

/**
 * Resolve a filial ativa.
 *
 * Com uma única filial, resolve sozinha e sem exigir escolha (RN-47).
 * Com várias, usa a escolhida — desde que o usuário a alcance. Uma escolha
 * inválida cai na primeira permitida, em vez de falhar: o usuário não deve
 * ficar travado porque um identificador antigo ficou guardado na sessão.
 *
 * Devolve `null` apenas quando o usuário não tem filial alguma, o que a
 * RN-50 impede que aconteça.
 */
export function resolveActiveBranch(
  allowedBranchIds: readonly string[],
  chosenBranchId?: string | undefined,
): string | null {
  const first = allowedBranchIds[0]
  if (first === undefined) return null

  if (chosenBranchId !== undefined && allowedBranchIds.includes(chosenBranchId)) {
    return chosenBranchId
  }

  return first
}

/**
 * Indica se a interface deve oferecer seleção de filial.
 *
 * Falso com uma única filial — e nesse caso o seletor **não é renderizado**,
 * não apenas escondido ou desabilitado (RN-47).
 */
export function requiresBranchSelection(allowedBranchIds: readonly string[]): boolean {
  return allowedBranchIds.length > 1
}

/**
 * Indica se uma filial pode ser inativada.
 *
 * RN-48: a última filial ativa não pode ser inativada — o sistema nunca fica
 * sem filial, o que deixaria todo dado operacional órfão.
 */
export function canDeactivateBranch(activeBranchCount: number): boolean {
  return activeBranchCount > 1
}
