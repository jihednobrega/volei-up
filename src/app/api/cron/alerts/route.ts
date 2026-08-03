/**
 * Rotina agendada de alertas de segurança — SECURITY-14.
 *
 * Executada a cada hora pelo agendamento da plataforma.
 *
 * ⚠️ Esta rota é acessível pela internet. A proteção é um segredo
 * compartilhado no cabeçalho — sem ele, qualquer pessoa poderia acioná-la
 * repetidamente e inundar a caixa de entrada do desenvolvedor, ou usar a
 * rota como canal de negação de serviço contra o banco.
 */

import { NextResponse } from 'next/server'
import { collectCounts, evaluateFindings, sendAlertEmail } from '@/lib/infra/alerts'
import { log } from '@/lib/infra/log'
import { withCorrelation } from '@/lib/infra/correlation'

/** Sempre dinâmica: consulta o estado corrente do banco. */
export const dynamic = 'force-dynamic'

export async function GET(request: Request): Promise<NextResponse> {
  const expected = process.env['CRON_SECRET']
  const provided = request.headers.get('authorization')

  // Falha fechada (SECURITY-15): sem segredo configurado, a rota nega.
  // O contrário — liberar quando não configurado — deixaria a rota aberta
  // exatamente no ambiente onde alguém esqueceu de configurá-la.
  if (expected === undefined || provided !== `Bearer ${expected}`) {
    log.security('Acionamento não autorizado da rotina de alertas')
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  return withCorrelation(async () => {
    try {
      const counts = await collectCounts(new Date())
      const findings = evaluateFindings(counts)

      if (findings.length === 0) {
        return NextResponse.json({ status: 'ok', findings: 0 })
      }

      log.security('Achados de segurança na janela avaliada', {
        attemptCount: findings.length,
      })

      await sendAlertEmail(findings)

      return NextResponse.json({ status: 'ok', findings: findings.length })
    } catch (error) {
      log.error('Falha na rotina de alertas', {
        errorName: error instanceof Error ? error.name : 'UnknownError',
      })
      // Devolve 500 para que a plataforma registre a falha do agendamento —
      // uma rotina de alertas que falha em silêncio é pior que não existir.
      return NextResponse.json({ error: 'Falha interna' }, { status: 500 })
    }
  })
}
