/**
 * Registrador estruturado — LC-04, PO-02, SECURITY-03.
 *
 * ⚠️ FILTRO POR LISTA DE PERMISSÃO. O registrador aceita apenas campos
 * declarados como seguros. Qualquer outro é descartado, e não redigido — não
 * há valor em gravar `cpf: "[REDIGIDO]"`, que já revela que a pessoa tem CPF
 * naquele contexto.
 *
 * A escolha por lista de permissão em vez de exclusão é o que faz a regra
 * sobreviver ao tempo: um campo novo acrescentado a uma entidade nasce fora
 * do registro. Com lista de exclusão, ele entraria por padrão e alguém
 * precisaria lembrar de removê-lo.
 */

import { currentCorrelationId } from './correlation'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

/** Categoria do registro. Eventos de segurança são distintos de erros. */
export type LogCategory = 'application' | 'security'

/**
 * Campos permitidos em metadados de registro.
 *
 * Nenhum dado pessoal consta desta lista. Identificadores são permitidos
 * porque não revelam a pessoa por si sós, e são o que permite correlacionar
 * um problema com um registro do banco.
 */
const ALLOWED_META_FIELDS = [
  'userId',
  'branchId',
  'targetId',
  'targetType',
  'action',
  'route',
  'method',
  'statusCode',
  'durationMs',
  'attemptCount',
  'errorName',
  'errorCode',
] as const

type AllowedMetaField = (typeof ALLOWED_META_FIELDS)[number]

export type LogMeta = Partial<Record<AllowedMetaField, string | number | boolean>>

interface LogEntry {
  readonly timestamp: string
  readonly level: LogLevel
  readonly category: LogCategory
  readonly message: string
  readonly correlationId: string | undefined
  readonly meta?: Record<string, unknown>
}

/**
 * Filtra metadados pela lista de permissão.
 *
 * Exportada para teste — a regra precisa ser verificável, não apenas
 * documentada.
 */
export function filterMeta(meta: Record<string, unknown> | undefined): Record<string, unknown> {
  if (meta === undefined) return {}

  const filtered: Record<string, unknown> = {}
  for (const field of ALLOWED_META_FIELDS) {
    if (Object.hasOwn(meta, field)) {
      filtered[field] = meta[field]
    }
  }
  return filtered
}

function emit(
  level: LogLevel,
  category: LogCategory,
  message: string,
  meta?: Record<string, unknown>,
): void {
  const filtered = filterMeta(meta)

  const entry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    category,
    message,
    correlationId: currentCorrelationId(),
    ...(Object.keys(filtered).length > 0 ? { meta: filtered } : {}),
  }

  const serialized = JSON.stringify(entry)

  // Saída padrão: capturada pelos registros da plataforma (Infrastructure
  // Design, Q3=A). Eventos relevantes à segurança também vão para a tabela
  // de auditoria, que é permanente.
  if (level === 'error') {
    console.error(serialized)
  } else if (level === 'warn') {
    console.warn(serialized)
  } else {
    console.log(serialized)
  }
}

export const log = {
  debug: (message: string, meta?: LogMeta): void => emit('debug', 'application', message, meta),
  info: (message: string, meta?: LogMeta): void => emit('info', 'application', message, meta),
  warn: (message: string, meta?: LogMeta): void => emit('warn', 'application', message, meta),
  error: (message: string, meta?: LogMeta): void => emit('error', 'application', message, meta),

  /** Evento relevante à segurança (PO-03). */
  security: (message: string, meta?: LogMeta): void => emit('info', 'security', message, meta),
}
