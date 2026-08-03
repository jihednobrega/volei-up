# Resumo do Repositório — U3 Financeiro

**Estágio**: CONSTRUCTION — Code Generation, Steps 7 a 9
**Gerado em**: 2026-08-01T04:00:00Z

---

## Arquivos

| Arquivo | Funções |
| ------- | ------: |
| `src/lib/db/payments.ts` | 9 |
| `src/lib/db/expenses.ts` | 6 |
| `src/lib/db/expense-categories.ts` | 6 |
| `src/lib/db/cutoff.ts` | **1** |
| `src/lib/db/finance-contract.test.ts` | 17 exemplos |

---

## Três ausências, e um teste para cada uma

Este é o eixo da camada. As ausências são a regra, e sem teste elas se
desfazem numa revisão distraída.

| Módulo | O que não existe | Regra | Se existisse |
| ------ | ---------------- | ----- | ------------ |
| `cutoff.ts` | Qualquer escrita | RN-134 | Mover a data mudaria retroativamente o que o sistema afirma garantir |
| `payments.ts` | `deletePayment` | RN-120 | O relatório de março mudaria em abril, sem explicação |
| `expense-categories.ts` | Exclusão | RN-131 | Despesas apontariam para categoria inexistente |

O teste de `cutoff.ts` é literal:

```typescript
expect(Object.keys(cutoffModule)).toEqual(['findCutoffDate'])
```

Mesmo estilo do teste que trava `retryRead` em `infra/retry.ts`. Acrescentar `setCutoffDate`
quebra a suíte e devolve a decisão à discussão, em vez de deixá-la passar.

---

## `findUnique` não aparece em lugar nenhum

Toda busca por identificador usa `findFirst` com filtro de filial.

`findUnique` ignoraria o escopo **por construção**: ele resolve pela chave primária, e um
identificador de outra filial devolveria o registro alheio. O mesmo vale para escrita —
`updateMany` e `deleteMany` com filtro, nunca `update` e `delete` por identificador.

O efeito prático: um identificador de outra filial **não faz nada**, em vez de atingir o
registro errado.

---

## O estorno não se repete

```typescript
where: { id, branchId: { in: [...scope.allowed] }, reversedAt: null }
```

O `reversedAt: null` impede que um segundo estorno sobrescreva o motivo do primeiro. Sem ele, o
registro preservado passaria a contar outra história — e o motivo é justamente o que responde,
seis meses depois, à pergunta "por que este pagamento foi estornado".

Por isso o motivo é **parâmetro obrigatório** na assinatura de `reversePayment`, não opcional.

---

## O mês de referência é normalizado nas duas pontas

Na gravação e na consulta, sempre para o primeiro dia do mês.

Sem isso, um pagamento gravado com dia 17 e outro com dia 3 pareceriam **meses diferentes** na
agregação — e a situação do mês, que soma os pagamentos daquele mês, veria só um deles.

Ambas as pontas têm teste.

---

## A taxa de matrícula fica fora da agregação mensal

`findPaymentsByMonth` filtra `type: 'MONTHLY_FEE'`.

A taxa não cobre mês algum (RN-116). Incluí-la quitaria uma mensalidade que ninguém pagou — e o
aluno sumiria da lista de pendências do primeiro mês por causa de uma taxa de entrada.

---

## A situação do mês não vem do banco

Nenhuma consulta devolve `SETTLED`, `PARTIAL` ou `OPEN`. Elas devolvem **pagamentos**; a situação
é derivada por `settlementOf` na camada de domínio.

Uma consulta que "já viesse com o status pronto" reintroduziria, por outro caminho, o campo que o
esquema deliberadamente não tem.

`findPaymentsByMonth` entrega os pagamentos já agrupados por mês porque a alternativa seria uma
consulta por mês — numa matrícula de um ano, doze idas ao banco para montar uma tela.

---

## `cutoff.ts` não recebe `BranchScope`

É a única consulta da unidade sem escopo de filial, e é intencional: a data de corte pertence à
**instalação**, não a uma unidade. O sistema passou a ser fonte de verdade para todas as filiais
no mesmo dia.

Tem teste verificando que a consulta não filtra por filial — para que a exceção seja deliberada e
não vire brecha copiada para outro lugar.

---

## A assimetria entre pagamento e despesa, em código

| | `payments.ts` | `expenses.ts` |
| --- | --- | --- |
| Corrigir | `reversePayment` | `updateExpense` |
| Apagar | não existe | `deleteExpense` |

O critério está escrito no cabeçalho dos dois arquivos: a família pode questionar uma cobrança; a
despesa é a contabilidade do dono consigo mesmo.

---

## Testes

| Grupo | Exemplos |
| ----- | -------: |
| Escopo de filial | 7 |
| Agregação por mês | 4 |
| Ausências deliberadas | 6 |

Todos interceptam **o argumento enviado ao Prisma**, não o resultado. Um teste sobre o resultado
só pegaria a falha com banco provisionado e dados; assim, ela aparece no portão de integração
contínua.

---

## O que não está coberto

| Item | Motivo |
| ---- | ------ |
| Consultas contra dados reais | Exigem banco — Build and Test |
| Desempenho dos índices | Idem |

⚠️ **Nada foi compilado nem executado.**
