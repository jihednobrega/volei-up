/**
 * Identificador de correlação — LC-07, PO-01.
 *
 * Toda requisição recebe um identificador propagado por todos os registros que
 * ela gerar.
 *
 * É o que transforma "o sistema deu erro ontem" num diagnóstico possível. Sem
 * ele, o relato do cliente não se conecta a nenhum registro — e o dono da
 * escola não vai saber informar horário exato, tela nem sequência de cliques.
 */

import { AsyncLocalStorage } from 'node:async_hooks'
import { randomUUID } from 'node:crypto'

interface RequestContext {
  readonly correlationId: string
}

const storage = new AsyncLocalStorage<RequestContext>()

/** Executa uma operação dentro de um contexto de correlação. */
export function withCorrelation<T>(fn: () => T, correlationId?: string): T {
  return storage.run({ correlationId: correlationId ?? randomUUID() }, fn)
}

/**
 * Identificador da requisição corrente.
 *
 * Devolve `undefined` fora de um contexto — o registrador trata esse caso
 * sem falhar, porque um erro no mecanismo de diagnóstico não pode derrubar a
 * operação que ele deveria diagnosticar.
 */
export function currentCorrelationId(): string | undefined {
  return storage.getStore()?.correlationId
}

/** Gera um identificador novo. Usado quando não há contexto ativo. */
export function newCorrelationId(): string {
  return randomUUID()
}
