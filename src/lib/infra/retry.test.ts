import { describe, expect, it, vi } from 'vitest'
import * as retryModule from './retry'
import { retryRead } from './retry'

/**
 * Repetição — LC-06, PR-01.
 *
 * O teste mais importante deste arquivo não verifica comportamento: verifica
 * uma **ausência**. O módulo não deve exportar nenhuma função capaz de
 * envolver uma escrita, hoje ou no futuro.
 */

function transientError(): Error {
  const error = new Error('Connection terminated unexpectedly')
  error.name = 'PrismaClientKnownRequestError'
  return error
}

function permanentError(): Error {
  const error = new Error('Registro não encontrado')
  error.name = 'NotFoundError'
  return error
}

describe('retryRead', () => {
  it('devolve o resultado na primeira tentativa bem-sucedida', async () => {
    const operation = vi.fn().mockResolvedValue('ok')
    await expect(retryRead(operation, 'leitura-teste')).resolves.toBe('ok')
    expect(operation).toHaveBeenCalledTimes(1)
  })

  it('repete em falha transitória e devolve o resultado', async () => {
    const operation = vi
      .fn()
      .mockRejectedValueOnce(transientError())
      .mockResolvedValue('ok')

    await expect(retryRead(operation, 'leitura-teste')).resolves.toBe('ok')
    expect(operation).toHaveBeenCalledTimes(2)
  })

  it('não repete falha permanente', async () => {
    // Repetir um erro de permissão ou de validação só atrasa a resposta,
    // sem chance nenhuma de sucesso.
    const operation = vi.fn().mockRejectedValue(permanentError())

    await expect(retryRead(operation, 'leitura-teste')).rejects.toThrow('Registro não encontrado')
    expect(operation).toHaveBeenCalledTimes(1)
  })

  it('desiste após o limite de tentativas', async () => {
    const operation = vi.fn().mockRejectedValue(transientError())

    await expect(retryRead(operation, 'leitura-teste')).rejects.toThrow()
    expect(operation).toHaveBeenCalledTimes(3)
  })

  it('propaga o erro original, sem envolvê-lo', async () => {
    // Envolver o erro esconderia a causa real de quem lê o registro.
    const original = permanentError()
    const operation = vi.fn().mockRejectedValue(original)

    await expect(retryRead(operation, 'leitura-teste')).rejects.toBe(original)
  })
})

describe('contrato do módulo — LC-06', () => {
  it('exporta exatamente uma função', () => {
    const exported = Object.keys(retryModule)
    expect(exported).toEqual(['retryRead'])
  })

  it('não expõe nenhuma função de repetição genérica ou de escrita', () => {
    // ⚠️ Este teste protege uma decisão de projeto, não um comportamento.
    //
    // Um lançamento de pagamento repetido automaticamente produz duplicidade
    // financeira — a classe de erro que destrói a confiança no controle
    // financeiro, que é o produto sendo entregue.
    //
    // Se alguém acrescentar `retry` ou `retryWrite` "para completar o
    // módulo", este teste falha e a decisão volta à discussão em vez de
    // passar despercebida numa revisão.
    const forbidden = ['retry', 'retryWrite', 'retryAny', 'retryOperation', 'withRetry']
    const exported = Object.keys(retryModule)

    for (const name of forbidden) {
      expect(exported).not.toContain(name)
    }
  })
})
