# Plano de Code Generation — U1 Fundação e Acesso

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Unidade**: U1 — Fundação e Acesso
**Estágio**: CONSTRUCTION — Code Generation, Parte 1 (Planejamento)
**Criado em**: 2026-07-31T19:04:51Z

> **Este plano é a única fonte de verdade da geração de código.** A Parte 2 executa exatamente
> o que está aqui, na ordem definida, marcando cada passo `[x]` ao concluí-lo. Nada fora deste
> plano é gerado.

---

## 1. Contexto da unidade

### Histórias implementadas

| História | Título | Criticidade |
| -------- | ------ | :---------: |
| US-01 | Entrar no sistema | 🔴 |
| US-02 | Gerenciar os usuários professores | ⚪ |
| US-03 | Restringir o acesso do professor | 🔴 |
| US-19 | Tela inicial do meu perfil *(versão mínima)* | ⚪ |
| US-20 | Rastrear quem fez cada lançamento | ⚪ |
| US-21 | Gerenciar unidades | 🔴 |

### Dependências

**De outras unidades**: nenhuma. U1 é a base — não depende de nada.
**Que dependem dela**: U2, U3 e U4 dependem inteiramente desta unidade.

### Entidades do banco desta unidade

`Usuario` · `Unidade` · `UsuarioUnidade` · `RegistroAuditoria` · `TentativaAcesso`

### Contratos que esta unidade estabelece para as demais

| Contrato | Consumido por |
| -------- | ------------- |
| Guardas `requireDono`, `requireProfessor`, `requireUsuario` | Toda ação e consulta de U2, U3, U4 |
| Tipo `EscopoUnidade`, sem construtor público | Toda consulta operacional |
| Módulo restrito `lib/db/professor/` | U2 (lista da aula do dia) |
| Núcleo `Dinheiro` | U2 (preços), U3 (lançamentos), U4 (relatórios) |
| Núcleo `Calendario` | U2 (dia da aula), U4 (vencimentos, períodos) |
| Serviço de auditoria | U2 (matrículas), U3 (lançamentos) |
| Tratador global de erro e registrador | Todas |

---

## 2. Localização do código

**Raiz do workspace**: `c:\Users\Jihed\Documents\dev\Portfolio\up`
**Tipo**: Greenfield, aplicação única (monolito modular)

### ⚠️ Desvio deliberado do padrão sugerido

A regra `code-generation.md` sugere, para greenfield monolítico multi-unidade, a estrutura
`src/{unit-name}/` e `tests/{unit-name}/`. **Este projeto não a adota**, por duas razões
decorrentes de decisões já aprovadas:

1. **O Next.js App Router impõe convenção de roteamento** — `src/app/` em local fixo, com a
   estrutura de pastas definindo as rotas. Aninhar sob `src/u1-fundacao-e-acesso/` quebraria o
   roteamento do framework.
2. **A decisão Q2=A do Units Generation** define que as unidades são **fases de construção, não
   artefatos separados**. Não há módulo "U1" no código — há arquivos que a U1 cria e que as
   unidades seguintes acrescentam. Uma pasta por unidade sugeriria uma separação que não existe
   e envelheceria mal: a U2 editaria arquivos dentro de `src/u1-.../`.

A estrutura adotada é a definida no `docs/tech-env.md` e confirmada pela decisão Q1=C do
Application Design — camadas no topo, domínios dentro. **Nenhum código de aplicação em
`aidlc-docs/`.**

### Estrutura a criar

> **Idioma do código**: nomes de arquivo, identificadores, tipos e modelos **em inglês**.
> A interface permanece em português do Brasil (RNF-49). Glossário completo em
> `docs/tech-env.md`, seção 9.

```text
up/
├── src/
│   ├── app/
│   │   ├── login/
│   │   ├── change-password/
│   │   ├── (app)/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── users/
│   │   │   └── branches/
│   │   ├── api/cron/alerts/
│   │   ├── layout.tsx
│   │   ├── error.tsx
│   │   └── global-error.tsx
│   ├── components/
│   │   ├── ui/
│   │   └── app/
│   ├── lib/
│   │   ├── domain/
│   │   │   ├── money.ts
│   │   │   ├── calendar.ts
│   │   │   ├── branch.ts
│   │   │   ├── password.ts
│   │   │   └── throttle.ts
│   │   ├── db/
│   │   │   ├── client.ts
│   │   │   ├── users.ts
│   │   │   ├── branches.ts
│   │   │   ├── audit.ts
│   │   │   ├── login-attempts.ts
│   │   │   └── teacher/
│   │   ├── actions/
│   │   │   ├── auth.ts
│   │   │   ├── users.ts
│   │   │   └── branches.ts
│   │   ├── schemas/
│   │   ├── infra/
│   │   │   ├── correlation.ts
│   │   │   ├── log.ts
│   │   │   ├── error.ts
│   │   │   ├── retry.ts
│   │   │   └── rate-limit.ts
│   │   └── auth.ts
│   └── types/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── tests/
│   └── e2e/
├── .github/workflows/
└── [arquivos de configuração na raiz]
```

---

## 3. Passos de execução

> Ordem obrigatória. Cada passo depende do anterior.

### Step 1 — Estrutura do projeto

- [x] Manifesto do projeto, com versão do gerenciador fixada — `package.json`
- [x] Configuração de TypeScript em modo estrito — `tsconfig.json`, com `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes`
- [x] Configuração do Next.js, com cabeçalhos de segurança (SECURITY-04) — `next.config.ts`
- [x] Configuração do Tailwind, com os tokens da identidade visual — `src/app/globals.css`. Marca: `#102544` primária, `#FD6B5E` secundária. **Fonte institucional segue pendente (I-05)** — pilha de sistema como interina
- [x] Configuração de análise estática e formatação — `eslint.config.mjs` com **a fronteira do Prisma e o INV-04 como regras de lint**, `.prettierrc.json`
- [x] Configuração do executor de testes e do framework de propriedades — `vitest.config.ts`, `vitest.setup.ts`
- [x] Configuração do Playwright — `playwright.config.ts`, com **celular como projeto padrão**
- [x] `.gitignore`, incluindo `.env.local`
- [x] `.env.example`, **sem nenhum valor real**
- [ ] Estrutura de diretórios — criada conforme os arquivos são gerados

### Step 2 — Esquema de banco e migração

- [x] `prisma/schema.prisma` com as 5 entidades da U1 — `Branch`, `User`, `UserBranch`, `AuditLog`, `LoginAttempt`
- [x] Índices definidos conforme PD-03 — 10 índices, cada um com o uso comentado
- [x] Restrições: e-mail único, chave composta do vínculo, campos obrigatórios
- [x] Enumerações de núcleo — `Role`, `Weekday`, `AuditAction`, `AuditTarget`
- [ ] Migração inicial — requer banco provisionado
- [ ] Semente com a filial padrão e o primeiro dono (RN-46)
- [ ] Cliente Prisma como instância única (LC-02, PE-02)

*Atende: US-21, INV-08, RN-46*

### Step 3 — Camada de domínio

- [x] `domain/money.ts` — `Cents`, `sum`, `subtract`, `formatBRL`, `parseCents`, `isZero`, `isValidAmount`
- [x] `domain/calendar.ts` — `weekdayOf`, `isDueOn`, `resolveDayOfMonth`, `monthRange`, `normalizeRange`, `referenceMonthOf`, `compareMonths`
- [x] `domain/branch.ts` — `BranchScope` sem construtor público, `canAccessBranch`, `resolveActiveBranch`, `requiresBranchSelection`, `canDeactivateBranch`
- [x] `domain/password.ts` — `checkNewPassword`, `passwordRejectionMessage`, `normalizeEmail`
- [x] `domain/throttle.ts` — `progressiveDelayMs`, `isOriginRateLimited`, `throttleWindowStart`
- [x] Nenhuma função lê o relógio; nenhuma acessa banco — verificado nos 5 módulos

*Atende: INV-04, INV-05, INV-08, RN-01 a RN-03, RN-12*

### Step 4 — Testes da camada de domínio

- [x] Testes por exemplo de cada função pura — **41 exemplos** nos 5 módulos
- [x] **Propriedade**: soma comutativa e associativa; lista vazia é zero (PBT-03)
- [x] **Propriedade**: `formatBRL` → `parseCents` preserva o valor (PBT-02, round-trip)
- [x] **Propriedade**: `parseCents` nunca devolve zero em entrada inválida
- [x] **Propriedade**: toda data mapeia para exatamente um dia da semana
- [x] **Propriedade**: `resolveDayOfMonth` sempre devolve data existente no mês
- [x] **Propriedade**: com uma única filial, o escopo resolve sem seleção
- [x] **Propriedade**: a filial ativa sempre pertence às filiais do usuário (INV-08)
- [x] **Propriedade**: o atraso é monotônico e nunca ultrapassa o teto (RN-14)
- [x] Geradores de domínio com restrições reais (PBT-07) — `domain/generators.ts`
- [x] Semente registrada em falha (PBT-08) — `vitest.setup.ts`
- [x] **28 propriedades** no total

*Meta: 100% de cobertura da camada de domínio (NFR-35)*

### Step 5 — Resumo da camada de domínio

- [x] `aidlc-docs/construction/u1-fundacao-e-acesso/code/dominio-summary.md`

### Step 6 — Camada de repositório

- [x] `db/client.ts` — instância única, pool (LC-02, PE-02)
- [x] `db/users.ts` — projeção padrão sem hash; exceção única e nomeada para autenticação
- [x] `db/branches.ts` — filiais e vínculos, com substituição transacional
- [x] `db/audit.ts` — somente escrita, com filtro por lista de permissão (RN-33, RN-34)
- [x] `db/login-attempts.ts` — atraso por conta e limite por origem (LC-01, PS-03)
- [x] `db/teacher/index.ts` — módulo restrito, com contratos de projeção fixados
- [x] Nenhum arquivo fora de `db/` importa o cliente Prisma

*Atende: INV-06, RN-30 a RN-36, SECURITY-11*

### Step 7 — Testes da camada de repositório

- [x] **Propriedade**: nenhuma serialização de auditoria contém campo sensível (RN-34) — `db/audit.test.ts`, 4 propriedades sobre entidades contaminadas geradas
- [x] Teste de que o módulo do professor devolve apenas os campos permitidos (NFR-37) — `db/teacher/index.test.ts`, com contrato verificável em tempo de execução
- [x] **Propriedade**: todo registro completo de aluno viola o contrato do professor — confirma que o teste pega o erro que se pretende evitar
- [ ] **Propriedade**: consulta escopada nunca retorna registro fora das filiais do usuário (NFR-38) — *requer banco; ver nota abaixo*
- [ ] Testes de integração das operações de repositório — *requerem banco de teste provisionado*

> **Nota sobre os dois itens em aberto**: dependem de um banco de teste, que só
> existe após o provisionamento. São executados na fase de Build and Test, com
> `DATABASE_URL` apontando para o banco de homologação. Deixá-los `[ ]` é
> deliberado — marcar como concluído sem banco seria falso.
>
> As duas propriedades **verificáveis sem banco** — o filtro da auditoria e o
> contrato de projeção do professor — são justamente as que protegem dado
> pessoal, e essas estão cobertas agora.

### Step 8 — Resumo da camada de repositório

- [x] `aidlc-docs/construction/u1-fundacao-e-acesso/code/repositorio-summary.md`

### Step 9 — Componentes de infraestrutura

- [x] `infra/correlation.ts` (LC-07) — `AsyncLocalStorage`, sem repasse manual
- [x] `infra/log.ts` — estruturado, com **filtro por lista de permissão** (LC-04)
- [x] `infra/error.ts` + `app/error.tsx` + `app/global-error.tsx` (LC-03)
- [x] `infra/retry.ts` — **incapaz de envolver escrita**: exporta apenas `retryRead` (LC-06)
- [x] `infra/rate-limit.ts` (LC-01) — orquestra contagem e decisão, sem serviço externo

*Atende: PO-01 a PO-03, PR-01, PR-03, PR-04*

### Step 10 — Autenticação e ações

- [x] `lib/auth.ts` — Auth.js, guardas e `BranchScope` sem construtor público
- [x] `schemas/auth.ts`, `schemas/user.ts`, `schemas/branch.ts` — validação Zod com limites de comprimento (SECURITY-05)
- [x] `actions/auth.ts` — entrar, sair, trocar senha
- [x] `actions/users.ts` — cadastrar, editar, desativar, redefinir senha, vincular filiais
- [x] `actions/branches.ts` — cadastrar, editar, inativar, alternar ativa
- [x] Middleware de rota — `src/middleware.ts`, com a troca obrigatória de senha (RN-07)
- [x] Rota agendada de alertas (SECURITY-14) — `app/api/cron/alerts/route.ts` + `infra/alerts.ts`

*Atende: US-01, US-02, US-03, US-21, RN-04 a RN-29, RN-46 a RN-55*

### Step 11 — Testes de ações

- [x] Validação de entrada de todas as ações (SECURITY-05) — `schemas/schemas.test.ts`, 14 exemplos e 4 propriedades
- [x] Filtro do registrador (SECURITY-03) — `infra/log.test.ts`, 4 exemplos e 4 propriedades
- [x] Tratamento de erro e falha fechada (SECURITY-15) — `infra/error.test.ts`, 9 exemplos
- [x] Contrato do módulo de repetição (LC-06) — `infra/retry.test.ts`, 7 exemplos, incluindo o teste que protege a decisão de projeto
- [x] Limiares de alerta (SECURITY-14) — `infra/alerts.test.ts`, 9 exemplos e 4 propriedades
- [ ] **Teste de autorização** no nível da ação: professor não alcança operação do dono (NFR-37) — *requer banco*
- [ ] **Teste de escopo** no nível da ação: operação não alcança filial não vinculada (NFR-38) — *requer banco*
- [ ] Teste de indistinguibilidade das falhas de autenticação (RN-09, RN-10) — *requer banco*
- [ ] Teste do atraso progressivo e do limite por origem, ponta a ponta — *requer banco*

> **Nota sobre os quatro itens em aberto**: as ações dependem de sessão real e
> de banco. Testá-las com simulação de `next-auth`, `next/headers` e
> `next/cache` produziria testes que verificam a simulação, não o sistema.
>
> A **lógica de decisão** por trás de cada um já está coberta na camada de
> domínio, que é pura: `progressiveDelayMs`, `isOriginRateLimited`,
> `canAccessBranch` e `resolveActiveBranch` têm propriedades verificadas. O
> que falta é a integração, e ela pertence à fase de Build and Test.

### Step 12 — Resumo das ações

- [ ] `aidlc-docs/construction/u1-fundacao-e-acesso/code/acoes-summary.md`

### Step 13 — Componentes de interface

- [x] Componentes base — `ui/Button`, `ui/Field`, `ui/EmptyState`, `ui/Modal`
- [x] `login/page.tsx` e `SignInForm`
- [x] `change-password/page.tsx` e `ChangePasswordForm`
- [x] `(app)/layout.tsx`, `AppHeader`, `RoleNavigation`, `SignOutButton`
- [x] `BranchSelector` — **não renderizado com uma única filial** (RN-47), com barreira dupla
- [x] `(app)/page.tsx`, `OwnerPanel`, `TeacherPanel`, com estados vazios
- [x] `(app)/users/page.tsx` e `UserManagement` com três modais
- [x] `(app)/branches/page.tsx` e `BranchManagement` com três modais
- [x] `data-testid` em todo elemento interativo, no padrão `{componente}-{papel}`
- [x] Alvos de toque de 44px, rótulos visíveis, contraste AA, zoom liberado

*Atende: US-19, RNF-05, NFR-46 a NFR-52*

### Step 14 — Testes de interface

- [x] Testes de componente com lógica — `BranchSelector`, `RoleNavigation`, `Field`: 17 exemplos
- [x] Teste de que o seletor de filial **não renderiza** com uma única filial — verifica ausência do DOM, não `display: none`
- [x] Especificações end-to-end — `tests/e2e/u1-access.spec.ts`, 12 cenários
- [ ] Execução dos testes end-to-end — *requer banco com massa de teste; roda em Build and Test*

### Step 15 — Resumo da interface

- [x] `aidlc-docs/construction/u1-fundacao-e-acesso/code/interface-summary.md`

### Step 16 — Documentação

- [x] `README.md` — visão, instalação, execução, testes, invariantes e como são protegidos
- [x] `docs/operacao.md` — provisionamento, implantação, migração, recuperação (Q6=A, NFR-42)
- [x] `docs/decisoes.md` — **15 decisões** com motivo e o que cada uma impede

### Step 17 — Artefatos de implantação

- [x] Fluxo de integração contínua com os portões — `.github/workflows/ci.yml`
- [x] Geração de SBOM no build (SECURITY-10) — publicado como artefato, retenção de 90 dias
- [x] Configuração de auditoria de dependências — `pnpm audit:deps`, falha em severidade alta
- [x] Configuração de agendamento da rotina de alertas — `vercel.json`, de hora em hora
- [x] Região de execução fixada — `gru1`, mesma do banco
- [x] `.env.example` completo, documentado
- [ ] Atualização automatizada de dependências — *requer repositório Git; ainda não inicializado*

---

## 4. Rastreabilidade

| História | Passos que a implementam |
| -------- | ------------------------ |
| US-01 | 2, 3, 6, 9, 10, 11, 13, 14 |
| US-02 | 2, 6, 10, 11, 13, 14 |
| US-03 | 6, 10, 11, 13 |
| US-19 | 13, 14 |
| US-20 | 2, 6, 7, 9 |
| US-21 | 2, 3, 6, 10, 11, 13 |

---

## 5. Escopo estimado

| Item | Quantidade |
| ---- | ---------- |
| Passos | 17 |
| Arquivos de aplicação | ~55 a 70 |
| Arquivos de teste | ~20 a 25 |
| Entidades de banco | 5 |
| Rotas | 6 |
| Ações de servidor | ~12 |

**Ordem de dependência**: domínio antes de repositório, repositório antes de ações, ações
antes de interface. Testes imediatamente após a camada que testam, nunca ao final.

---

## 6. Restrições de geração

| Restrição | Origem |
| --------- | ------ |
| Nenhum código de aplicação em `aidlc-docs/` | Regra crítica do AI-DLC |
| Somente `lib/db/**` importa o cliente Prisma | Application Design |
| Nenhuma função de domínio lê o relógio ou acessa banco | INV-05, Q2=B |
| `EscopoUnidade` sem construtor público | INV-08, PS-02 |
| Módulo do professor com projeção fixa e mínima | INV-06, PS-02 |
| Dinheiro sempre em centavos inteiros | INV-04 |
| `data-testid` em todo elemento interativo | Regra de automação do AI-DLC |
| Nenhum segredo no repositório | SECURITY-12 |
| Repetição nunca envolve escrita | PR-01 |

---
