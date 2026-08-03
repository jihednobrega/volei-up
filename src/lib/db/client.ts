/**
 * Cliente Prisma — LC-02, PE-01, PE-02.
 *
 * ⚠️ FRONTEIRA ESTRUTURAL: este é o **único** módulo do sistema que importa o
 * cliente Prisma. Nenhum componente de domínio, ação de servidor ou tela
 * acessa o banco diretamente — todo acesso passa por `src/lib/db/**`.
 *
 * INSTÂNCIA ÚNICA (PE-02): em ambiente serverless, cada instância da função
 * abre suas próprias conexões contra um limite fixo do Postgres. Criar um
 * cliente por requisição esgota esse limite sob carga — e a falha resultante
 * aparece só em produção, de forma intermitente, sem reproduzir em
 * desenvolvimento. É o erro mais comum de aplicações Next com Postgres.
 *
 * A variável global preserva a instância entre recargas do servidor de
 * desenvolvimento, evitando o mesmo esgotamento localmente.
 */

import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    // SECURITY-03: sem registro de consulta em produção — parâmetros de
    // consulta podem conter dado pessoal.
    log: process.env.NODE_ENV === 'production' ? ['error'] : ['error', 'warn'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
