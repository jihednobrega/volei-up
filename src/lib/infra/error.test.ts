import { describe, expect, it } from 'vitest'
import {
  AuthenticationError,
  AuthorizationError,
  BusinessRuleError,
  GENERIC_ERROR_MESSAGE,
  failure,
  handleAction,
  success,
} from './error'

/**
 * Tratamento de erro — PR-03, PR-04, SECURITY-15, RNF-17.
 *
 * O princípio verificado aqui: em qualquer falha, o acesso fecha. Nenhum
 * caminho de erro concede permissão, contorna validação ou expõe detalhe
 * interno ao usuário final.
 */

describe('handleAction', () => {
  it('devolve o resultado de sucesso', async () => {
    const result = await handleAction(async () => success('valor'))
    expect(result).toEqual({ ok: true, data: 'valor' })
  })

  it('devolve a falha esperada com a mensagem própria', async () => {
    const result = await handleAction(async () => failure('E-mail já cadastrado.'))
    expect(result).toEqual({ ok: false, error: 'E-mail já cadastrado.' })
  })

  it('converte violação de regra de negócio em falha com mensagem específica', async () => {
    const result = await handleAction(async () => {
      throw new BusinessRuleError('Esta é a última unidade ativa.')
    })
    expect(result).toEqual({ ok: false, error: 'Esta é a última unidade ativa.' })
  })

  it('converte erro de autorização em falha, sem vazar detalhe', async () => {
    const result = await handleAction(async () => {
      throw new AuthorizationError()
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe('Acesso negado.')
  })

  it('converte erro de autenticação em falha', async () => {
    const result = await handleAction(async () => {
      throw new AuthenticationError()
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toContain('Sessão expirada')
  })

  it('devolve mensagem genérica em falha inesperada', async () => {
    // RNF-17: o usuário nunca vê detalhe interno. Uma mensagem de exceção de
    // banco pode conter trecho de consulta, e consultas carregam parâmetros
    // que podem ser dado pessoal.
    const result = await handleAction(async () => {
      throw new Error('relation "users" does not exist at character 42')
    })
    expect(result).toEqual({ ok: false, error: GENERIC_ERROR_MESSAGE })
  })

  it('não vaza o texto da exceção original ao usuário', async () => {
    const secretish = 'password=hunter2 host=db.interno.local'
    const result = await handleAction(async () => {
      throw new Error(secretish)
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).not.toContain('hunter2')
      expect(result.error).not.toContain('db.interno.local')
    }
  })

  it('nunca devolve sucesso quando houve exceção', async () => {
    // A propriedade central: falha fecha o acesso. Nenhum caminho de erro
    // pode produzir `ok: true`.
    const errors = [
      new Error('falha genérica'),
      new AuthorizationError(),
      new AuthenticationError(),
      new BusinessRuleError('regra'),
      'string lançada',
      null,
      undefined,
    ]

    for (const error of errors) {
      const result = await handleAction(async () => {
        throw error
      })
      expect(result.ok).toBe(false)
    }
  })

  it('a mensagem genérica orienta o que fazer, não o que houve', async () => {
    // NFR-50: o operador tem pouca familiaridade técnica. "Erro 500" não o
    // ajuda; "tente novamente em alguns instantes" ajuda.
    expect(GENERIC_ERROR_MESSAGE).toContain('Tente novamente')
    expect(GENERIC_ERROR_MESSAGE).not.toMatch(/\b(erro|error)\s*\d{3}\b/i)
  })
})
