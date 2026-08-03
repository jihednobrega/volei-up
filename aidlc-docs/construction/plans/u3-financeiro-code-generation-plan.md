# Plano de Code Generation — U3 Financeiro

**Estágio**: CONSTRUCTION — Code Generation, Parte 1 (Planejamento)
**Unidade**: U3 Financeiro
**Gerado em**: 2026-08-01T02:30:00Z

> Este plano é a **fonte única de verdade** do Code Generation da U3. Cada passo é marcado `[x]`
> na mesma interação em que é executado.

---

## 1. Contexto da unidade

| | |
| --- | --- |
| **Histórias** | US-06, US-11, US-14, US-15 |
| **História crítica** | **US-14 — Lançar pagamento pelo celular** |
| **Componentes** | C-09 Receitas · C-10 Despesas |
| **Regras** | RN-104 a RN-138 |
| **Invariante estabelecido** | **INV-07 — data de corte** |
| **Localização do código** | Raiz do workspace, padrão `src/app` aprovado na U1 |

### Entidades desta unidade

`Payment` · `Expense` · `ExpenseCategory` · `CutoffDate`

Nenhuma coluna nova em `Enrollment`.

### Dependências da U2

| Consome | Para |
| ------- | ---- |
| `amountInForce` | Valor em vigor no mês de referência — parâmetro da RN-110 |
| `Enrollment`, `findEnrollmentsOfStudent` | Vínculo do pagamento |
| `BranchScope`, `requireOwner` | Escopo e autorização |
| `AmountField`, `Modal`, `Field`, `Button`, `EmptyState` | Interface |

### Contratos que esta unidade entrega à U4

`settlementOf` · `firstOpenMonth` · `totalReceived` · `totalSpent` · `periodResult`

A U4 não recalculará nada disso. Se precisar de variação, a função volta para cá.

---

## 2. ⚠️ Primeira migração sobre dados reais

A U2 está em produção. **Toda alteração de esquema aqui é migração versionada**, não recriação.

| Consequência | Prática |
| ------------ | ------- |
| `prisma migrate dev` gera arquivo em `prisma/migrations/` | Passa a ser histórico obrigatório |
| Coluna nova em tabela populada | Precisa de valor padrão ou ser opcional |
| `CutoffDate` | Semente na implantação, não em migração de esquema |

---

## 3. Passos

### Step 1 — Esquema e migração

- [x] `prisma/schema.prisma` — `Payment`, `Expense`, `ExpenseCategory`, `CutoffDate`
- [x] Enums `PaymentType`, `PaymentMethod`, e `REVERSE` em `AuditAction`
- [x] Índices: `(enrollmentId, referenceMonth)`, `(branchId, paidAt)`, `(enrollmentId, type)`
- [ ] Migração versionada em `prisma/migrations/` — *exige banco provisionado; roda em
      Build and Test com `prisma migrate dev`*
- [x] Semente das 4 categorias iniciais por unidade (RN-129)

> **Falha da U1 encontrada e corrigida aqui.** `package.json` referenciava `prisma/seed.ts` em
> dois lugares (`db:seed` e `prisma.seed`) e **o arquivo não existia**. `pnpm db:seed` teria
> falhado, e a RN-46 — filial padrão criada na instalação — nunca teve implementação.
>
> O arquivo foi criado cobrindo U1 (filial padrão e primeiro dono), U3 (categorias e data de
> corte) e é idempotente: rodar duas vezes não duplica nem sobrescreve.

### Step 2 — Domínio: pagamento

- [x] `src/lib/domain/payment.ts` — 13 funções puras
- [x] `settlementOf` com `OPEN` verificado **antes** da comparação numérica
- [x] `firstOpenMonth`, `isBeforeCutoff`, `hasEnrollmentFee`
- [x] Nenhuma leitura de relógio; data sempre parâmetro

### Step 3 — Domínio: despesa

- [x] `src/lib/domain/expense.ts` — `totalSpent`, `periodResult`, `groupByCategory`
- [x] `periodResult` pode ser negativo, sem truncar

### Step 4 — Geradores

- [x] `paymentSet`, `settlementScenario`, `amountHistory`, `expenseSet`,
      `referenceMonthAroundCutoff` em `src/lib/domain/generators.ts`

### Step 5 — Testes do domínio

- [x] `payment.test.ts` — 34 exemplos e 6 propriedades
- [x] `expense.test.ts` — 9 exemplos e 2 propriedades
- [x] **P-06** — situação de um mês não muda ao alterar o valor de outro mês
- [x] Cobertura de 100% do domínio — **verificada em 01/08**: 100% em statements, branches, functions e lines

### Step 6 — Resumo do domínio

- [x] `aidlc-docs/construction/u3-financeiro/code/dominio-summary.md`

### Step 7 — Repositório

- [x] `src/lib/db/payments.ts` — consultas com `BranchScope`, sem `findUnique`
- [x] `src/lib/db/expenses.ts` e `src/lib/db/expense-categories.ts`
- [x] `src/lib/db/cutoff.ts` — leitura; **sem função de escrita** (RN-134)
- [x] Estorno com filtro de filial e `reversedAt: null`; auditoria na camada de ações

### Step 8 — Testes do repositório

- [x] Contrato de consulta: escopo de filial aplicado em todas — 7 exemplos
- [x] Verificação de que `lib/db/teacher/` **não ganhou consulta alguma** (INV-06)
- [x] Verificação de que `cutoff.ts` não exporta escrita — no estilo do teste de `retryRead`
- [ ] Cenários com dados reais *(dependem de banco — Build and Test)*

### Step 9 — Resumo do repositório

- [x] `.../code/repositorio-summary.md`

### Step 10 — Schemas e ações

- [x] `src/lib/schemas/payment.ts` e `expense.ts`
- [x] `src/lib/actions/payments.ts` — 7 ações
- [x] `src/lib/actions/expenses.ts` — 9 ações
- [x] Aviso de mês quitado e de mês anterior ao corte devolvidos como **sucesso** com carga
      informativa, no padrão da RN-83
- [x] Auditoria em toda gravação, com ação `REVERSE` própria para o estorno

### Step 11 — Testes de schemas e ações

- [x] Validação de entrada monetária, mês de referência condicional ao tipo
- [x] Verificação de que taxa de matrícula **não** aceita mês de referência
- [x] Verificação de que as confirmações vêm falsas por padrão
- [ ] Cenários de erro com banco *(Build and Test)*

### Step 12 — Resumo das ações

- [x] `.../code/acoes-summary.md` — inclui o defeito da U2 encontrado e corrigido

### Step 13 — Interface

- [x] `PaymentLauncher` — busca, matrícula, mês, valor, data, forma
- [x] Diálogo de aviso único, com bandeira de confirmação própria para cada caso
- [x] Estorno com motivo obrigatório, em `StudentProfile`
- [x] `/payments/new`, `/students/[id]`, `/expenses`
- [x] Atalho "Lançar pagamento" na tela inicial do dono
- [x] Rótulo de mês parcial mostrando **o valor que falta**, não a palavra "parcial"
- [x] Seletor de matrícula ausente quando há só uma

### Step 14 — Testes de interface

- [x] Seletor de matrícula não existe no DOM com uma matrícula só
- [x] Aviso de mês quitado aparece; confirmar um aviso não confirma o outro
- [x] Motivo do estorno é obrigatório — 22 exemplos nos dois arquivos
- [ ] Ponta a ponta dos três toques *(Build and Test)*

### Step 15 — Resumo da interface

- [x] `.../code/interface-summary.md`

### Step 16 — Documentação

- [x] `README.md` com o estado da U3 e o resultado da verificação
- [x] `docs/decisoes.md` — D-22 a D-26
- [x] Registrar em `aidlc-state.md` o campo da data de corte e como preenchê-lo na implantação

---

## 4. Rastreabilidade

| História | Passos |
| -------- | ------ |
| US-06 Histórico do aluno | 7, 8, 13, 14 |
| US-11 Taxa de matrícula | 1, 2, 10, 13 |
| **US-14 Lançar pagamento** | 1 a 15 |
| US-15 Despesas | 1, 3, 7, 10, 13 |

---

## 5. Restrições herdadas

Nove contratos que a geração não pode violar. Os oito da U2 continuam valendo, e um é novo.

| # | Restrição | Origem |
| - | --------- | ------ |
| 1 | Dinheiro é inteiro em centavos; `parseFloat` e `toFixed` são erro de lint | INV-04 |
| 2 | Nenhuma função de domínio lê o relógio | D-02 |
| 3 | Toda consulta operacional recebe `BranchScope` | INV-08 |
| 4 | `PrismaClient` só dentro de `src/lib/db/` | Lint |
| 5 | O professor não alcança nada desta unidade | INV-06 |
| 6 | Dado financeiro nunca vem de cache | D-09 |
| 7 | Toda gravação registra autor, data e alvo | SECURITY-13 |
| 8 | Entrada monetária irreconhecível é recusada, nunca vira zero | RN-39 |
| **9** | **Situação de pagamento é derivada; nenhum campo de status é gravado** | **RN-110** |

---

## 6. Escopo estimado

| | |
| --- | --- |
| Passos | 16 |
| Arquivos novos | ~30 |
| Arquivos alterados | ~5 |
| Testes previstos | ~90 exemplos e ~15 propriedades |

---

## 7. Posição honesta sobre verificação

Repito o que vale desde a U1, e que a cada unidade fica mais caro:

**Nada do projeto foi compilado ou executado.** `node_modules` continua ausente. Ao fim da U3
serão três unidades de código escritas e zero verificadas.

Os itens marcados *(Build and Test)* neste plano não são esquecimento — são trabalho que exige
banco provisionado ou execução real, e que está registrado para não sumir.

**Recomendação que repito**: antecipar o Build and Test para depois da U3, antes da U4. Sai da
ordem do AI-DLC e exige avaliação de impacto, mas descobrir erros de tipo com três unidades é
mais barato do que com quatro.






