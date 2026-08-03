# Decisões de Tecnologia

**Estágio**: CONSTRUCTION — NFR Requirements
**Gerado em**: 2026-07-31T19:04:51Z

> Resolve as três decisões deixadas em aberto no `docs/tech-env.md` e registra as escolhas
> exigidas pelas extensões ativas.

---

## 1. Decisões já fixadas no Technical Environment

Registradas aqui por completude; não foram reabertas.

| Camada | Escolha |
| ------ | ------- |
| Framework | Next.js 15+, App Router |
| Linguagem | TypeScript 5.x, modo estrito |
| Interface | Tailwind CSS 4.x + shadcn/ui |
| Validação | Zod |
| Formulários | React Hook Form |
| Autenticação | Auth.js (NextAuth) 5.x |
| Gerenciador de pacotes | pnpm 9+ |
| Hospedagem | Vercel, plano Pro |

---

## 2. Banco de dados gerenciado — **Neon**

**Decisão**: Neon (PostgreSQL gerenciado).

**Reversão declarada**: o `docs/tech-env.md` registrava Supabase como recomendação preliminar.
Duas decisões posteriores mudaram o quadro:

1. **Auth.js foi confirmado** como camada de autenticação. O principal diferencial do Supabase
   é o Supabase Auth — que não será usado.
2. **Não há requisito de armazenamento de arquivos** no MVP. Sem fotos de alunos, sem
   documentos. O Supabase Storage também não será usado.

Contratar Supabase significaria pagar por uma plataforma cujos dois diferenciais ficam
ociosos. O que o projeto precisa é Postgres gerenciado com backup — e é exatamente isso que o
Neon entrega, com custo menor e sem componentes inúteis.

**Alternativas descartadas**

| Alternativa | Motivo |
| ----------- | ------ |
| Supabase | Auth e Storage não utilizados; paga-se por capacidade ociosa |
| Postgres em VPS próprio | Transfere administração de servidor ao desenvolvedor, para sempre e de graça |
| Banco serverless não relacional | O domínio é fortemente relacional: matrícula liga aluno, turma, dias, unidade e pagamentos |

**Requisitos que a escolha precisa satisfazer**: backup automático diário com retenção mínima
de 7 dias (NFR-16), criptografia em repouso e TLS obrigatório (SECURITY-01), região com
latência adequada ao Brasil.

---

## 3. ORM — **Prisma**

**Decisão**: Prisma 5.x, mantendo a recomendação preliminar.

**Justificativa**: legibilidade do esquema e das consultas, e migrações versionadas —
requisito que se torna obrigatório a partir da U2 (NFR-45), quando existirem dados em produção.

O fator decisivo é o **NFR-42**: a documentação e o código devem ser suficientes para um
desenvolvedor terceiro assumir. Um esquema Prisma é legível por quem nunca viu o projeto; o
mesmo não vale para consultas construídas programaticamente.

**Alternativa descartada**: Drizzle — mais leve e com melhor tipagem em consultas complexas,
porém com curva de leitura maior para quem chega de fora. Trocaria uma vantagem técnica
marginal por uma desvantagem de manutenibilidade, contrariando o NFR-42.

---

## 4. Framework de testes de propriedade — **fast-check** *(PBT-09 — resolvido)*

**Decisão**: fast-check, integrado ao Vitest.

**Conformidade com o PBT-09**, item a item:

| Exigência | Atendimento |
| --------- | ----------- |
| Geradores personalizados para tipos de domínio | ✅ `fc.Arbitrary` compostos |
| Redução automática de casos falhos | ✅ Nativa |
| Reprodutibilidade por semente | ✅ Semente registrada em toda falha |
| Integração com o executor de testes existente | ✅ Vitest |

**Geradores de domínio a construir** (PBT-07), com restrições reais e não primitivas cruas:

| Gerador | Restrições |
| ------- | ---------- |
| `Centavos` | Inteiro não negativo, faixa realista de mensalidade |
| Entrada monetária textual | Formatos brasileiros válidos e inválidos, incluindo separadores mistos |
| Data | Faixa realista, cobrindo viradas de mês, anos bissextos e meses de 28 a 31 dias |
| `DiaSemana` e subconjuntos | Conjuntos não vazios, sem repetição |
| Entidade com campos sensíveis | Para verificar o filtro da auditoria |
| Usuário, unidades e registros | Para verificar o escopo de unidade (NFR-38) |

---

## 5. Cadeia de suprimentos *(SECURITY-10 — resolvido)*

| Necessidade | Ferramenta | Configuração |
| ----------- | ---------- | ------------ |
| Fixação de versões | `pnpm-lock.yaml` | Versionado; instalação em modo estrito na integração contínua |
| Varredura de vulnerabilidades | Auditoria do pnpm | Executada na integração contínua, falhando em severidade alta ou crítica |
| Atualização de dependências | Ferramenta automatizada de atualização | Agrupada, com periodicidade semanal |
| SBOM | CycloneDX para npm | Gerado a cada implantação de produção e versionado junto à release |
| Versão do gerenciador | Campo `packageManager` no manifesto | Impede divergência entre máquinas |
| Ações de integração contínua | Fixadas por identificador imutável | Sem referências móveis do tipo `latest` |

---

## 6. Versões fixadas

| Componente | Versão | Observação |
| ---------- | ------ | ---------- |
| Node.js | LTS ativa, fixada no manifesto e na integração contínua | Sem faixa aberta |
| pnpm | Fixada via `packageManager` | — |
| PostgreSQL | 16+ | Definido pelo provedor |
| Next.js, React, Prisma, Zod, Tailwind | Fixadas pelo arquivo de bloqueio | Atualização por processo, nunca automática em produção |

---

## 7. Ferramentas de qualidade

| Necessidade | Ferramenta |
| ----------- | ---------- |
| Testes unitários e de propriedade | Vitest + fast-check |
| Testes de componente | Testing Library |
| Testes end-to-end | Playwright |
| Análise estática | ESLint |
| Formatação | Prettier |
| Verificação de tipos | `tsc --noEmit` |

**Portão de integração contínua** (NFR-40): análise estática, verificação de tipos, testes
unitários e auditoria de dependências. Falha em qualquer um bloqueia a integração.

---

## 8. Decisões pendentes

| Item | Estágio de resolução |
| ---- | -------------------- |
| Ferramenta de rate limiting *(SECURITY-11)* | NFR Design |
| Serviço de alertas e retenção de logs *(SECURITY-14)* | Infrastructure Design |
| Região do banco de dados | Infrastructure Design |
| Estratégia de migração de esquema a partir da U2 | Infrastructure Design |

---

## 9. Registro de reversões

| Decisão | Antes | Agora | Motivo |
| ------- | ----- | ----- | ------ |
| Banco gerenciado | Supabase (preliminar) | **Neon** | Auth.js e ausência de armazenamento de arquivos tornam os diferenciais do Supabase ociosos |
| Escala-alvo | ~400 alunos | **1.500 alunos, 10 unidades** | Decisão Q1=C de suportar múltiplas unidades |

Nenhuma outra decisão do `docs/tech-env.md` foi revertida.
