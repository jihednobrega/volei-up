/**
 * Regras de senha — RN-01 a RN-03, SECURITY-12.
 *
 * Camada de domínio: funções puras. A comparação com o hash e a gravação
 * pertencem à camada de dados; aqui só vive a decisão sobre o que é uma
 * senha aceitável.
 */

/** Mínimo exigido pelo SECURITY-12. */
export const MIN_PASSWORD_LENGTH = 8

/** Resultado de uma validação, com a razão da recusa quando houver. */
export type PasswordCheck =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: PasswordRejection }

export type PasswordRejection =
  | 'TOO_SHORT'
  | 'TOO_COMMON'
  | 'SAME_AS_CURRENT'

/**
 * Senhas comuns e comprometidas (RN-02).
 *
 * Lista local em vez de consulta a serviço externo de vazamentos: adicionar
 * uma chamada de rede ao caminho de autenticação criaria uma dependência
 * externa no fluxo mais crítico do sistema — e uma indisponibilidade dela
 * impediria o dono de entrar.
 *
 * A lista cobre os padrões que aparecem de fato em uso brasileiro.
 */
const COMMON_PASSWORDS: ReadonlySet<string> = new Set([
  '12345678',
  '123456789',
  '1234567890',
  'password',
  'senha123',
  'senha1234',
  'qwertyui',
  'abc12345',
  '11111111',
  '00000000',
  'admin123',
  'volei123',
  'futebol1',
  'brasil123',
  'iloveyou',
  'princesa',
  'flamengo',
  'corinthians',
])

/** Normaliza para comparação com a lista de senhas comuns. */
function normalize(password: string): string {
  return password.trim().toLowerCase()
}

/**
 * Valida uma senha nova.
 *
 * `currentPassword` é opcional porque a regra RN-03 — senha diferente da
 * anterior — só se aplica na troca, não na criação.
 */
export function checkNewPassword(
  password: string,
  currentPassword?: string | undefined,
): PasswordCheck {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, reason: 'TOO_SHORT' }
  }

  if (COMMON_PASSWORDS.has(normalize(password))) {
    return { ok: false, reason: 'TOO_COMMON' }
  }

  if (currentPassword !== undefined && password === currentPassword) {
    return { ok: false, reason: 'SAME_AS_CURRENT' }
  }

  return { ok: true }
}

/**
 * Mensagem exibida ao usuário, em português (RNF-49).
 *
 * Cada mensagem diz **o que fazer**, não apenas o que houve — o operador tem
 * pouca familiaridade técnica (NFR-50).
 */
export function passwordRejectionMessage(reason: PasswordRejection): string {
  switch (reason) {
    case 'TOO_SHORT':
      return `A senha precisa ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`
    case 'TOO_COMMON':
      return 'Essa senha é muito comum e fácil de adivinhar. Escolha outra.'
    case 'SAME_AS_CURRENT':
      return 'A nova senha precisa ser diferente da atual.'
  }
}

/**
 * Normaliza e-mail para armazenamento e comparação.
 *
 * Minúsculas e sem espaços (casos de borda, Functional Design seção 9).
 * Sem isso, "Dono@Escola.com " e "dono@escola.com" seriam contas distintas.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}
