/**
 * Registro de auditoria — SECURITY-13, SECURITY-14, RN-30 a RN-36.
 *
 * ⚠️ SOMENTE ESCRITA. Este módulo não expõe operação de alteração nem de
 * remoção. A ausência é a garantia do SECURITY-14: a aplicação não pode
 * apagar os próprios registros.
 *
 * Retenção permanente, o que satisfaz a exigência de 90 dias do SECURITY-14
 * sem serviço externo de registros.
 */

import { Prisma, type AuditAction, type AuditTarget } from '@prisma/client'
import { prisma } from './client'

/**
 * Campos permitidos em `previousValue` e `newValue`, por tipo de alvo.
 *
 * ⚠️ LISTA DE PERMISSÃO, NÃO DE EXCLUSÃO (RN-33).
 *
 * A diferença é o que garante a regra ao longo do tempo: com lista de
 * exclusão, um campo novo acrescentado a uma entidade no futuro entraria no
 * registro por padrão, e alguém precisaria lembrar de excluí-lo. Com lista de
 * permissão, ele **nasce fora** — a omissão é segura.
 *
 * Proibição absoluta (RN-34): senha, hash de senha, CPF, telefone e segredo
 * de MFA nunca constam desta lista, para nenhum alvo.
 */
const ALLOWED_FIELDS: Readonly<Record<AuditTarget, readonly string[]>> = {
  USER: ['name', 'email', 'role', 'active', 'mustChangePassword', 'mfaEnabled'],
  BRANCH: ['name', 'active'],
  // Alvos das unidades seguintes. Declarados agora para que a regra já
  // esteja em vigor quando as entidades existirem.
  STUDENT: ['name', 'birthDate', 'active'],
  CLASS: ['name', 'level', 'schedule', 'teacherId', 'active'],
  ENROLLMENT: ['studentId', 'classId', 'monthlyAmount', 'dueDay', 'active'],
  PAYMENT: ['enrollmentId', 'amount', 'paidAt', 'method', 'referenceMonth'],
  EXPENSE: ['description', 'amount', 'spentAt', 'categoryId'],
} as const

/**
 * Filtra um objeto pela lista de permissão do alvo.
 *
 * Devolve `undefined` quando não sobra nada — evita gravar `{}` sem
 * significado no registro.
 */
export function sanitizeForAudit(
  target: AuditTarget,
  value: Record<string, unknown> | null | undefined,
): Prisma.InputJsonValue | undefined {
  if (value === null || value === undefined) return undefined

  const allowed = ALLOWED_FIELDS[target]
  const filtered: Record<string, unknown> = {}

  for (const field of allowed) {
    if (Object.hasOwn(value, field)) {
      filtered[field] = value[field]
    }
  }

  return Object.keys(filtered).length > 0
    ? (filtered as Prisma.InputJsonValue)
    : undefined
}

/** Evento de acesso: entrada, falha, saída, negação, limite excedido. */
export interface AccessEventInput {
  readonly action: Extract<
    AuditAction,
    'SIGN_IN' | 'SIGN_IN_FAILED' | 'SIGN_OUT' | 'ACCESS_DENIED' | 'RATE_LIMITED'
  >
  readonly actorId?: string | undefined
  readonly attemptedEmail?: string | undefined
  readonly correlationId?: string | undefined
}

/** Alteração de dado: criação, atualização, desativação. */
export interface ChangeEventInput {
  /**
   * `REVERSE` entrou na U3: no registro de auditoria, "estornou" e "alterou"
   * respondem a perguntas diferentes seis meses depois (RN-120).
   */
  readonly action: Extract<AuditAction, 'CREATE' | 'UPDATE' | 'DEACTIVATE' | 'REVERSE'>
  readonly actorId: string
  readonly target: AuditTarget
  readonly targetId: string
  readonly branchId?: string | undefined
  readonly correlationId?: string | undefined
  /**
   * Q7=C: preenchidos apenas em alterações financeiras e de matrícula.
   * Nas demais, passar `undefined` — só metadados são registrados (RN-32).
   */
  readonly previousValue?: Record<string, unknown> | undefined
  readonly newValue?: Record<string, unknown> | undefined
}

/** Registra um evento de acesso (RN-30). */
export async function recordAccessEvent(input: AccessEventInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      action: input.action,
      actorId: input.actorId ?? null,
      attemptedEmail: input.attemptedEmail ?? null,
      correlationId: input.correlationId ?? null,
    },
  })
}

/**
 * Registra uma alteração de dado (RN-31, RN-32).
 *
 * Os valores anterior e novo passam obrigatoriamente pelo filtro por lista de
 * permissão — não há caminho que os grave sem filtrar.
 */
export async function recordChangeEvent(input: ChangeEventInput): Promise<void> {
  await prisma.auditLog.create({
    data: {
      action: input.action,
      actorId: input.actorId,
      targetType: input.target,
      targetId: input.targetId,
      branchId: input.branchId ?? null,
      correlationId: input.correlationId ?? null,
      previousValue: sanitizeForAudit(input.target, input.previousValue) ?? Prisma.DbNull,
      newValue: sanitizeForAudit(input.target, input.newValue) ?? Prisma.DbNull,
    },
  })
}

/**
 * Consulta o histórico de um registro. Leitura, nunca alteração.
 * Exclusiva do papel OWNER — a guarda é aplicada na ação que a chama.
 */
export function findAuditTrail(target: AuditTarget, targetId: string) {
  return prisma.auditLog.findMany({
    where: { targetType: target, targetId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      action: true,
      previousValue: true,
      newValue: true,
      createdAt: true,
      actor: { select: { id: true, name: true } },
    },
  })
}
