# Componentes de Interface — U3 Financeiro

**Estágio**: CONSTRUCTION — Functional Design (U3)
**Gerado em**: 2026-08-01T02:15:00Z

---

## 1. Rotas novas

| Rota | Papel | História |
| ---- | ----- | -------- |
| `/payments/new` | Dono | US-14 — lançamento rápido |
| `/students/[id]` | Dono | US-06 — ficha e histórico |
| `/expenses` | Dono | US-15 — lista e lançamento |

**Nenhuma alcançável pelo professor.** `requireOwner` em cada página, e de novo em cada ação
(RN-138).

### Alteração em rota existente

`/` — a tela inicial do dono ganha o atalho **"Lançar pagamento"**, que é o toque 1 da US-14.

---

## 2. Hierarquia

```text
/payments/new
  PaymentLauncher                     (client)
    StudentSearch                     -- busca por nome, filtra em memoria
    EnrollmentChooser                 -- so aparece com 2+ matriculas
    ReferenceMonthField               -- sugere primeiro mes em aberto
    AmountField                       -- reaproveitado da U2
    PaymentMethodField
    DateField
    SettlementWarningDialog           -- RN-118
    CutoffWarningDialog               -- RN-135

/students/[id]
  StudentProfile                      (server)
    StudentSummary
    EnrollmentHistoryCard[]           -- ativas e encerradas
      MonthSettlementRow[]            -- situacao derivada por mes
      PaymentRow[]
        ReversalDialog                -- RN-120
    EnrollmentFeeCard                 -- separada das mensalidades

/expenses
  ExpenseManagement                   (client)
    ExpenseForm
    CategorySelect
      NewCategoryDialog
    ExpenseList
    PeriodResultCard                  -- receitas, despesas, resultado
```

---

## 3. Componentes reaproveitados da U2

| Componente | Uso aqui |
| ---------- | -------- |
| `AmountField` | Valor do pagamento e da despesa — já traz a pré-visualização e a recusa de entrada irreconhecível |
| `Modal` | Avisos e confirmações |
| `Field`, `Button`, `EmptyState` | Formulários e listas |

`AmountField` entra **sem o aviso de vigência** (`effectiveNoticeMonth` ausente) — aquele texto é
da alteração de mensalidade, não do lançamento de pagamento.

---

## 4. `PaymentLauncher` — o componente crítico

### Propriedades

| Propriedade | Tipo | Origem |
| ----------- | ---- | ------ |
| `students` | lista com id e nome | Servidor, alunos ativos da unidade |
| `lastMethod` | forma de pagamento ou nulo | Última usada pelo dono |
| `cutoffDate` | data | Servidor |

### Estados

| Estado | Efeito na tela |
| ------ | -------------- |
| Nenhum aluno escolhido | Só a busca aparece |
| Aluno com **uma** matrícula | Matrícula já selecionada, sem seletor visível |
| Aluno com **duas ou mais** | Seletor com turma, dias e valor de cada uma |
| Matrícula escolhida | Mês, valor, data e forma aparecem preenchidos |

### A ausência do seletor de matrícula é intencional

Quando o aluno tem uma matrícula só — o caso comum — **não existe seletor na tela**. Não aparece
desabilitado nem pré-selecionado com uma opção; simplesmente não está lá.

Mesmo princípio da U2 (D-16): um controle com uma única opção é uma decisão que o dono precisa
processar sem ter decisão nenhuma a tomar.

### O que a tela mostra sem perguntar

| Informação | Quando |
| ---------- | ------ |
| "Faltam R$ 50,00 neste mês" | Mês sugerido está parcial (RN-119) |
| "Março, abril e maio em aberto" | Há mais de um mês em atraso |
| Valor em vigor daquele mês | Sempre, como valor sugerido |

O caso parcial é **informação, não confirmação** — decisão da Ambiguidade 1. O dono vê o que
falta e segue; não responde a nada.

---

## 5. Diálogos de aviso

Ambos seguem o padrão da U2 (D-17): **avisam e oferecem caminho**, nunca bloqueiam.

### `SettlementWarningDialog` (RN-118)

Dispara **apenas** quando o mês já está quitado.

```text
Marco de Joaozinho ja esta quitado.

  R$ 150,00 recebido em 05/03, via PIX

Pode ser correcao ou pagamento adiantado.
Se estiver certo, confirme.

[ Revisar ]  [ Lancar assim mesmo ]
```

### `CutoffWarningDialog` (RN-135)

```text
Fevereiro e anterior ao inicio do sistema (01/03/2026).

Esse periodo ficou nas planilhas. O lancamento sera
registrado e marcado como anterior ao inicio.

[ Revisar ]  [ Lancar assim mesmo ]
```

---

## 6. `ReversalDialog` (RN-120)

```text
Estornar pagamento

  R$ 150,00 - marco - recebido em 05/03 via PIX

O lancamento continua no historico, marcado como
estornado. Ele sai das somas.

Motivo (obrigatorio):
[________________________________]

[ Cancelar ]  [ Estornar ]
```

O motivo é campo obrigatório de texto livre. É o que responde, seis meses depois, à pergunta "por
que este pagamento foi estornado".

---

## 7. Situação do mês — como aparece

| Situação | Rótulo | Cor |
| -------- | ------ | --- |
| `SETTLED` | "Pago" | Sucesso |
| `PARTIAL` | "Faltam R$ 50,00" | Atenção |
| `OPEN` | "Em aberto" | Neutro |

⚠️ O rótulo de `PARTIAL` **mostra o valor**, não a palavra "parcial". "Parcial" obriga o dono a
abrir para descobrir quanto falta; o valor responde na própria lista.

Contraste conferido para as três cores sobre a superfície clara, conforme o padrão da U1.

---

## 8. Validação de formulário

| Campo | Regra na tela | Regra no servidor |
| ----- | ------------- | ----------------- |
| Valor | `AmountField` recusa entrada irreconhecível | RN-105, RN-107 |
| Mês de referência | Obrigatório para mensalidade, ausente para taxa | RN-108, RN-109 |
| Data | Não pode ser futura | Idem |
| Forma | Obrigatória | RN-104 |
| Motivo do estorno | Obrigatório | RN-120 |

A tela evita o engano; o servidor recusa o ataque. A tela nunca é fronteira de confiança.

---

## 9. Acessibilidade e toque

Mesmos requisitos da U1 e U2: alvo de 44px, rótulo visível, erro associado ao campo, mensagens em
português.

**Específico desta unidade**: o teclado numérico decimal em todo campo de valor, e o mês de
referência como seletor de mês — não campo de data livre, que abriria um seletor de dia que não
significa nada aqui.

---

## 10. Rastreabilidade

| História | Componentes |
| -------- | ----------- |
| US-06 | `StudentProfile`, `EnrollmentHistoryCard`, `PaymentRow`, `EnrollmentFeeCard` |
| US-11 | `PaymentLauncher` (tipo taxa), `EnrollmentFeeCard` |
| **US-14** | `PaymentLauncher` e toda a sua árvore |
| US-15 | `ExpenseManagement`, `ExpenseForm`, `CategorySelect`, `PeriodResultCard` |
