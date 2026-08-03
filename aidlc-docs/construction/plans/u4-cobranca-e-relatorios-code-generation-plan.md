# Plano de Code Generation — U4 Cobrança e Relatórios

**Estágio**: CONSTRUCTION — Code Generation, Parte 1 (Planejamento)
**Unidade**: U4 Cobrança e Relatórios
**Gerado em**: 2026-08-01T22:00:00Z

> Fonte única de verdade do Code Generation da U4. Cada passo é marcado `[x]` na mesma interação
> em que é executado.

---

## 1. Contexto

| | |
| --- | --- |
| **Histórias** | US-16, US-17, US-18 — **todas críticas** |
| **Regras** | RN-139 a RN-175 |
| **Entidade nova** | `BillingMessageTemplate` — apenas uma |
| **Produção** | Entrega final |

### O que muda de natureza

A U4 é a primeira unidade que **fala com terceiros**. Um erro de destinatário não produz tela
confusa nem número errado: produz **uma cobrança no WhatsApp de quem não devia recebê-la**, com
valor e nome de aluno.

### A unidade quase não coleta entrada

Ela lê e apresenta. O perfil de risco muda: menos validação de formulário, mais atenção ao que é
exibido, a quem, e a partir de qual regra de atribuição.

---

## 2. ⚠️ Alteração em código já entregue

Decorre da C2 = A do esclarecimento.

| Arquivo | Mudança |
| ------- | ------- |
| `src/lib/actions/expenses.ts` | `periodSummaryAction` passa a usar `attributionMonth` |
| `src/app/(app)/expenses/page.tsx` | Receita do mês passa a competência |
| Testes correspondentes | Atualizados na mesma interação |

**Não é retrabalho.** A U3 está correta; passa a responder outra pergunta. O que se ganha é uma
definição única de "receita do mês" no sistema inteiro — sem ela, o dono veria dois valores para
março em duas telas.

---

## 3. Passos

### Step 1 — Esquema e migração

- [x] `BillingMessageTemplate` em `prisma/schema.prisma`, único por filial
- [x] Semente do texto padrão por filial, em `prisma/seed.ts` (RN-146)
- [ ] Migração versionada — *exige banco; Build and Test*

### Step 2 — Domínio: cobrança

- [x] `src/lib/domain/billing.ts` — `resolveDueDate`, `isDueOn`, `recipientOf`,
      `renderTemplate`, `buildWhatsAppLink`
- [x] ⚠️ `recipientOf` **não consulta idade** — com o comentário explicando por quê
- [x] `isDueOn` filtra isento **antes** do cálculo de data

### Step 3 — Domínio: inadimplência e relatórios

- [x] `src/lib/domain/delinquency.ts` — `isOverdue`, `pendingMonths`, `sortByOldest`
- [x] `src/lib/domain/reporting.ts` — `attributionMonth`, `revenueByClass`,
      `revenueInPeriod`, `comparePeriods`, `countExempt`
- [x] ⚠️ `attributionMonth` com as duas exceções **antes** da regra geral

### Step 4 — Geradores

- [x] `enrollmentWithDueDay`, `monthWithFewDays`, `studentContacts`, `paymentMix`,
      `templateText`

### Step 5 — Testes do domínio

- [x] `billing.test.ts` — 28 exemplos, propriedades P-13, P-17, P-18
- [x] `delinquency.test.ts` — 15 exemplos, propriedades P-11, P-12
- [x] `reporting.test.ts` — 22 exemplos, propriedades P-14, P-15, **P-16**
- [x] Cobertura do domínio de volta a 100% nos quatro eixos

### Step 6 — Resumo do domínio

- [x] `.../u4-cobranca-e-relatorios/code/dominio-summary.md`

### Step 7 — Repositório

- [x] `src/lib/db/billing.ts` — leitura e gravação do texto da cobrança
- [x] `src/lib/db/dues.ts` — matrículas ativas e pagamentos do mês, em lote
- [x] `src/lib/db/reports.ts` — pagamentos, despesas, turmas e inadimplência
- [x] Verificação de que `lib/db/teacher/` continua sem consulta desta unidade

### Step 8 — Testes do repositório

- [x] Contrato de consulta: escopo de filial em todas — 6 exemplos
- [x] Nenhuma consulta traz telefone para lista que não precise dele — 3 exemplos

### Step 9 — Resumo do repositório

- [x] `.../code/repositorio-summary.md`

### Step 10 — Schemas e ações

- [x] `src/lib/schemas/billing.ts`
- [x] `src/lib/actions/billing.ts` — 4 ações
- [x] `src/lib/actions/reports.ts` — 5 ações
- [x] ⚠️ **Alterar `periodSummaryAction`** para competência (seção 2)

### Step 11 — Testes de schemas e ações

- [x] Texto vazio recusado; padrão restaurável, com fonte única do texto
- [x] Marcador desconhecido não quebra a renderização — propriedade na fronteira
- [x] Aviso sem contato devolve o caminho para a ficha
- [x] `periodSummaryAction` passa a somar por atribuição

### Step 12 — Resumo das ações

- [x] `.../code/acoes-summary.md`

### Step 13 — Interface

- [x] `DueTodayList` com o aviso integrado
- [x] `/reports` — resultado, receita por turma, inadimplência, isentos, comparação
- [x] `/settings/billing-message` com pré-visualização e "restaurar padrão"
- [x] Tela inicial reordenada: vencimentos primeiro (Q8=A)
- [x] ⚠️ **Alterar `/expenses`** para competência, com o rótulo ajustado
- [x] Turma sem receita aparece com zero, não some
- [x] Inadimplência mostra o valor que falta, não a palavra

### Step 14 — Testes de interface

- [x] Isento não aparece na lista de vencimentos
- [x] Linha quitada permanece, sem botão de aviso
- [x] Sem contato → botão leva à ficha, não some
- [x] Pré-visualização reflete o texto digitado — 20 exemplos nos dois arquivos

### Step 15 — Resumo da interface

- [x] `.../code/interface-summary.md`

### Step 16 — Documentação e fechamento

- [x] `README.md` — estado final das quatro unidades
- [x] `docs/decisoes.md` — D-27 a D-31
- [x] `docs/divida-tecnica.md` — reavaliada; **DT-01 cresceu** com as 9 ações da U4
- [x] Registrar em `aidlc-state.md` que a construção terminou

---

## 4. Rastreabilidade

| História | Passos |
| -------- | ------ |
| US-16 Vencimentos e aviso | 1, 2, 5, 7, 10, 13, 14 |
| US-17 Receita e resultado | 3, 5, 7, 10, 13 |
| US-18 Inadimplência | 3, 5, 7, 10, 13 |
| US-19 Tela inicial completa | 13 |

---

## 5. Restrições herdadas

As nove da U3 continuam. Duas novas, próprias desta unidade.

| # | Restrição | Origem |
| - | --------- | ------ |
| 1 a 9 | As nove da U3 | — |
| **10** | **`recipientOf` não consulta idade** | RN-148, P-13 |
| **11** | **Todo pagamento é atribuído a exatamente um mês** | RN-156 a RN-159, P-16 |

---

## 6. Escopo estimado

| | |
| --- | --- |
| Passos | 16 |
| Arquivos novos | ~22 |
| Arquivos alterados | ~6, dos quais **2 são da U3** |
| Testes previstos | ~70 exemplos e ~10 propriedades |

---

## 7. Verificação

Diferente das unidades anteriores, esta nasce com a ferramenta funcionando. **Cada camada é
compilada e testada antes da próxima** (D-26), e não ao final.

Continua fora do alcance sem banco provisionado: migrações, testes de integração e os fluxos do
Playwright (DT-04).

⚠️ E continua aberta a **DT-01** — a camada de ações sem teste. A U4 acrescenta duas ações novas
a essa dívida. Isso está registrado, não resolvido.





