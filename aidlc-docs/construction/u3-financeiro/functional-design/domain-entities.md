# Entidades de Domínio — U3 Financeiro

**Estágio**: CONSTRUCTION — Functional Design (U3)
**Gerado em**: 2026-08-01T02:15:00Z

Numeração de regras continua a da U2, que terminou em RN-103.

---

## 1. Visão geral

Quatro entidades novas e uma alteração em entidade existente.

```text
Branch (U1)
  |
  +-- Enrollment (U2) ----+
  |                       |
  |                  Payment  (novo)  -- tipo: MENSALIDADE | TAXA_MATRICULA
  |                       |
  |                       +-- reversedById --> Payment (estorno, RN-118)
  |
  +-- Expense (novo) --> ExpenseCategory (novo)
  |
  +-- CutoffDate (novo, um por instalação)
```

**Nada aqui é alcançável pelo papel professor** (INV-06). O módulo `lib/db/teacher/` não ganha
uma única consulta nesta unidade.

---

## 2. `Payment` — pagamento recebido

Registra dinheiro que **entrou**. Um pagamento pertence sempre a uma matrícula, e portanto a um
aluno, a uma turma e a uma filial.

| Campo | Tipo | Observação |
| ----- | ---- | ---------- |
| `id` | identificador | |
| `branchId` | referência a `Branch` | INV-08 |
| `enrollmentId` | referência a `Enrollment` | Nunca nulo — todo pagamento tem matrícula |
| `type` | `MONTHLY_FEE` \| `ENROLLMENT_FEE` | Q5=A |
| `amount` | inteiro em centavos | INV-04 |
| `paidAt` | data | **Data em que o dinheiro entrou** (Q7=A) |
| `method` | `PIX` \| `CASH` \| `CARD` \| `TRANSFER` | Q6=A |
| `referenceMonth` | mês, ou **nulo** | Nulo apenas quando `type = ENROLLMENT_FEE` |
| `reversedAt` | data ou nulo | Preenchido quando estornado (Q4=A) |
| `reversalReason` | texto ou nulo | Preenchido junto com `reversedAt` |
| `note` | texto ou nulo | Observação livre do dono |

### Por que `enrollmentId` e não `studentId`

O aluno pode ter duas matrículas — é cenário de aceite da US-14. Um pagamento preso ao aluno não
saberia qual mensalidade quitou, e o relatório por turma da U4 não teria como atribuir a receita.

A consulta por aluno continua possível: `Payment → Enrollment → Student`.

### Por que `referenceMonth` aceita nulo

A taxa de matrícula não cobre um mês; ela cobre a entrada na escola (Q5=A). Forçar um mês nela
faria a taxa aparecer no cálculo de situação daquele mês, quitando uma mensalidade que ninguém
pagou.

⚠️ A nulidade é **condicionada ao tipo**, e essa condição é regra (RN-108), não convenção.

### Índices necessários

| Índice | Consulta que ele atende |
| ------ | ----------------------- |
| `(enrollmentId, referenceMonth)` | Situação do mês — a consulta mais frequente |
| `(branchId, paidAt)` | Resultado do período e relatórios da U4 |
| `(enrollmentId, type)` | Verificação de taxa já paga (RN-114) |

---

## 3. `Expense` — despesa da escola

| Campo | Tipo | Observação |
| ----- | ---- | ---------- |
| `id` | identificador | |
| `branchId` | referência a `Branch` | **Nunca nulo** (Q9=A) |
| `categoryId` | referência a `ExpenseCategory` | |
| `description` | texto | Obrigatório |
| `amount` | inteiro em centavos | INV-04 |
| `spentAt` | data | Quando o dinheiro saiu |
| `note` | texto ou nulo | |

### `branchId` nunca nulo — e o que isso custa

Mantém o INV-08 sem exceção: todo dado operacional pertence a exatamente uma unidade.

**Risco assumido, registrado**: uma despesa realmente compartilhada entre duas unidades — o
contador, o marketing — é lançada numa delas por escolha do dono. Se a escola abrir a segunda
unidade e isso incomodar, vira ajuste. É consequência da decisão Q9=A e do fato de o recurso
multiunidade nunca ter sido pedido pelo cliente.

---

## 4. `ExpenseCategory` — categoria de despesa

| Campo | Tipo | Observação |
| ----- | ---- | ---------- |
| `id` | identificador | |
| `branchId` | referência a `Branch` | Categoria pertence à unidade |
| `name` | texto | Único dentro da unidade |
| `isSystem` | booleano | Verdadeiro nas quatro iniciais |
| `active` | booleano | Categoria em uso não é excluída, é inativada |

### Lista inicial (Q8=B)

| Nome | `isSystem` |
| ---- | ---------- |
| Aluguel de quadra | ✅ |
| Material | ✅ |
| Pagamento de professores | ✅ |
| Outros | ✅ |

Lista curta de propósito. Uma lista longa vira rolagem no celular, e categorias chutadas —
"marketing", "transporte" — seriam suposições minhas, não informação do cliente.

O dono cria as demais conforme precisa.

---

## 5. `CutoffDate` — a data de corte ⚠️

Um único registro por instalação. Materializa o INV-07.

| Campo | Tipo | Observação |
| ----- | ---- | ---------- |
| `id` | identificador | Registro único |
| `date` | data | A fronteira contratual |
| `recordedAt` | data e hora | Quando foi gravada |
| `recordedBy` | referência a `User` ou nulo | Nulo se gravada por semente de implantação |

### Por que é uma entidade e não uma variável de ambiente

Decisão Q2 do esclarecimento. Uma variável de ambiente alterada no painel da Vercel moveria a
fronteira contratual **sem deixar rastro** no sistema nem no registro de auditoria.

Como registro no banco, ela sobrevive a reimplantação, aparece em consulta como qualquer outro
dado e sua alteração passa por auditoria.

### Não é editável pela interface

Não existe tela, ação ou formulário que altere a data de corte. Alterá-la exige intervenção
técnica deliberada.

**Motivo**: mover a data para trás faria o sistema passar a afirmar que garante meses que ele
nunca teve. É o tipo de botão cujo efeito o dono não tem como prever.

---

## 6. Alteração em entidade existente

### `Enrollment` (U2)

Nenhuma coluna nova. A taxa de matrícula **não** vira campo da matrícula (opção B da Q5,
rejeitada) — ela é um `Payment` com tipo próprio.

> Se a taxa fosse campo de `Enrollment`, ela sumiria do histórico de pagamentos do aluno — que é
> exatamente a tela da US-06, onde o dono responde à família que questiona uma cobrança.

---

## 7. O que **não** é entidade

| Conceito | Por que não é armazenado |
| -------- | ------------------------ |
| **Situação do mês** (pago, parcial, em aberto) | Derivada da soma dos pagamentos daquele mês comparada ao valor em vigor (RN-110) |
| **Total recebido no período** | Derivado |
| **Resultado do período** | Derivado: receitas − despesas |
| **Meses em aberto de uma matrícula** | Derivado, a partir do início da matrícula até o mês corrente |

### A razão de nada disso ser campo

É a mesma da decisão D-18, e vale repetir porque nesta unidade o custo do erro é maior.

Um campo `status` gravado no pagamento estaria correto no instante da gravação e **erraria** em
todo evento posterior que mudasse a conta: um estorno, um complemento, uma alteração do valor da
matrícula com vigência no mês seguinte.

O campo mostraria "pago" num mês que voltou a ficar em aberto — e o dono descobriria pela
reclamação da família, não pelo sistema.

---

## 8. Rastreabilidade

| Entidade | Histórias | Regras |
| -------- | --------- | ------ |
| `Payment` | US-06, US-11, US-14 | RN-104 a RN-121 |
| `Expense` | US-15 | RN-122 a RN-128 |
| `ExpenseCategory` | US-15 | RN-129 a RN-132 |
| `CutoffDate` | US-14 | RN-133 a RN-135 |
