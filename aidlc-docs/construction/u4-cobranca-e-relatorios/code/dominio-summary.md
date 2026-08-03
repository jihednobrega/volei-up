# Resumo do Domínio — U4 Cobrança e Relatórios

**Estágio**: CONSTRUCTION — Code Generation, Steps 1 a 6
**Gerado em**: 2026-08-03T04:00:00Z

---

## Arquivos

| Arquivo | Conteúdo |
| ------- | -------- |
| `prisma/schema.prisma` | `BillingMessageTemplate` — a única entidade nova |
| `prisma/seed.ts` | Texto padrão de cobrança por filial (RN-146) |
| `src/lib/domain/billing.ts` | 6 funções |
| `src/lib/domain/reporting.ts` | 8 funções |
| `src/lib/domain/delinquency.ts` | 3 funções |
| `src/lib/domain/generators.ts` | 5 geradores novos |
| Testes | 3 arquivos, 63 exemplos e 8 propriedades |

---

## Estado da verificação

```
typecheck   limpo
tests       535 passando, 35 arquivos
cobertura   domínio 100% em statements, branches, functions e lines
```

Steps 2 a 4 passaram na **primeira execução**. As correções vieram só da cobertura.

---

## A função que concentra a decisão da unidade

`attributionMonth` responde: **em qual mês este pagamento aparece?**

```typescript
if (payment.type === 'ENROLLMENT_FEE') return startOfMonth(payment.paidAt)   // RN-157
if (reference < startOfMonth(cutoff))  return startOfMonth(cutoff)           // RN-158
return reference                                                             // RN-156
```

### As exceções vêm antes da regra, e isso não é estética

**A taxa não tem mês de referência.** Avaliá-la pela regra geral devolveria a data de pagamento
por acidente ou nulo por descuido — e a US-11 exige literalmente que a taxa seja contabilizada
como receita.

**O corte precisa vir antes** pelo mesmo motivo: a regra geral devolveria março, e afirmar algo
sobre março é o que o INV-07 proíbe. Aquele mês ficou nas planilhas.

---

## ⚠️ `recipientOf` não consulta a idade

É a decisão de maior consequência da unidade, e a mais fácil de "corrigir".

```typescript
// A idade NÃO aparece em lugar nenhum desta função.
if (guardianPhone !== null) return { kind: 'GUARDIAN', ... }
if (ownPhone !== null)      return { kind: 'STUDENT', ... }
return null
```

A RN-60 mantém o responsável depois dos 18 anos **porque a relação financeira costuma
continuar**. Acrescentar `if (isAdult(...))` mandaria a cobrança para o aluno recém-adulto
enquanto o pai continua pagando — e o pai descobriria pelo filho.

**O modo de falha dessa correção não é teste vermelho. É uma cobrança no telefone errado.**

A propriedade **P-13** existe só para isso, e o comentário no código explica o porquê antes de
alguém tentar.

---

## A ordem das condições em `isDueOn`

O filtro de isenção vem **antes** do cálculo de data (RN-147). Não é otimização: é garantia de
que nenhum caminho alcança a comparação de dia com uma matrícula isenta.

Cobrar um aluno bolsista é constrangedor para as duas partes, e o erro seria do sistema.

---

## Três ramificações mortas removidas, não testadas

A cobertura do domínio caiu para 99,69% e a correção **não foi escrever teste para todas as
lacunas**.

| Onde | O que era | O que fiz |
| ---- | --------- | --------- |
| `delinquency.ts` | Verificação de mês posterior ao encerramento | **Removida** — o laço já para em `last` |
| `reporting.ts` | Mensalidade sem mês de referência | **Testada** — é caso real, por dado antigo |
| `reporting.ts` | Turma fora da lista, e pagamento fora do período | **Testados** — os dois são casos reais |

A verificação removida era redundante: `monthsBetween(startedAt, last)` nunca gera mês posterior
a `last`, e `last` já é a data de encerramento quando ela existe.

O comentário que ficou no lugar registra a razão — **ramo inalcançável esconde lacuna real de
cobertura atrás de número bonito**. A garantia continua verificada pela propriedade P-12, que
olha o resultado em vez da condição.

---

## Um caso que virou teste por ser real

**Turma inativada com pagamento no período.** Ela não vem na lista de turmas ativas, mas a
receita dela é real.

Se `revenueByClass` a descartasse, a soma por turma deixaria de bater com a receita do período —
quebrando a propriedade P-14, que é o que garante que os números fecham.

---

## Propriedades

| # | O que garante |
| - | ------------- |
| **P-13** | O responsável tem precedência, **em qualquer idade** |
| **P-16** | Todo pagamento cai em **exatamente um** mês |
| P-14 | Soma das turmas = receita do período |
| P-15 | Nenhuma atribuição cai antes do mês do corte |
| P-11 | Matrícula isenta nunca vence nem fica pendente |
| P-12 | Nenhuma pendência ultrapassa o encerramento |
| P-17 | `renderTemplate` nunca lança, com qualquer texto |
| P-18 | `resolveDueDate` devolve dia existente no mês |

### P-16 é a que sustenta o relatório inteiro

Se um pagamento pudesse cair em dois meses, a soma dos meses passaria da receita real. Se caísse
em nenhum — o caso da taxa sem a RN-157 —, ficaria abaixo.

---

## O texto padrão da cobrança está no `seed.ts`

Com aviso no próprio arquivo:

> ⚠️ **Este texto precisa passar pelo cliente antes da entrega.** Ele é editável pelo dono, mas a
> primeira mensagem que sair do sistema sairá com ele, em nome da escola.

A semente usa `update: {}` no `upsert`: se o dono já personalizou, rodar de novo **não
sobrescreve**.

---

## O que não está coberto

| Item | Motivo |
| ---- | ------ |
| Migração versionada | Exige banco — DT-04 |
| Consultas e ações | Steps 7 a 12 |
