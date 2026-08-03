/**
 * CPF — RN-58, RN-59, decisão Q1=A.
 *
 * Armazenado apenas com dígitos e validado pelo dígito verificador.
 *
 * Validar custa uma função pura e evita o erro de digitação silencioso — que
 * só apareceria no dia em que a escola precisasse do CPF para algo formal, e
 * aí sem forma de descobrir qual dígito estava errado.
 *
 * Armazenar como digitado seria pior: `123.456.789-01` e `12345678901`
 * seriam CPFs diferentes para o sistema, e a busca por irmãos deixaria de
 * funcionar.
 *
 * Camada de domínio: função pura, sem E/S.
 */

const CPF_LENGTH = 11

/** Remove tudo que não for dígito. */
export function normalizeCpf(input: string): string {
  return input.replace(/\D/g, '')
}

/**
 * Calcula um dígito verificador.
 *
 * O peso começa em `startWeight` e decresce até 2, conforme a regra oficial.
 */
function checkDigit(digits: readonly number[], startWeight: number): number {
  let total = 0
  for (let index = 0; index < digits.length; index++) {
    total += (digits[index] as number) * (startWeight - index)
  }
  const remainder = total % 11
  return remainder < 2 ? 0 : 11 - remainder
}

/**
 * Valida um CPF.
 *
 * Aceita com ou sem máscara — normaliza antes de verificar.
 *
 * Recusa sequências de dígitos repetidos (`11111111111`), que passam na
 * aritmética dos dígitos verificadores mas nunca são CPFs reais. Sem essa
 * checagem, `00000000000` seria aceito.
 */
export function isValidCpf(input: string): boolean {
  const normalized = normalizeCpf(input)

  if (normalized.length !== CPF_LENGTH) return false
  if (/^(\d)\1{10}$/.test(normalized)) return false

  const digits = [...normalized].map(Number)
  const base = digits.slice(0, 9)

  if (checkDigit(base, 10) !== digits[9]) return false
  if (checkDigit(digits.slice(0, 10), 11) !== digits[10]) return false

  return true
}

/**
 * Formata para exibição: `123.456.789-01`.
 *
 * Uso exclusivo de renderização — o armazenamento é sempre só de dígitos.
 * Devolve a entrada inalterada quando não tiver 11 dígitos, para não mascarar
 * um dado inválido com aparência de válido.
 */
export function formatCpf(input: string): string {
  const normalized = normalizeCpf(input)
  if (normalized.length !== CPF_LENGTH) return input

  return `${normalized.slice(0, 3)}.${normalized.slice(3, 6)}.${normalized.slice(6, 9)}-${normalized.slice(9)}`
}

/**
 * Mascara para exibição parcial: `***.***.789-01`.
 *
 * Usado quando o CPF precisa ser reconhecível sem ser exposto por inteiro
 * (RNF-15). Nunca alcança o papel TEACHER — a projeção dele não inclui CPF.
 */
export function maskCpf(input: string): string {
  const normalized = normalizeCpf(input)
  if (normalized.length !== CPF_LENGTH) return ''

  return `***.***.${normalized.slice(6, 9)}-${normalized.slice(9)}`
}
