# Resumo do Repositório — U4 Cobrança e Relatórios

**Estágio**: CONSTRUCTION — Code Generation, Steps 7 a 9
**Gerado em**: 2026-08-03T04:20:00Z

---

## Arquivos

| Arquivo | Funções |
| ------- | ------: |
| `src/lib/db/dues.ts` | 2 |
| `src/lib/db/reports.ts` | 4 |
| `src/lib/db/billing.ts` | 2 |
| `src/lib/db/billing-contract.test.ts` | 15 exemplos |

Verificação: typecheck limpo, **550 testes** passando.

---

## ⚠️ O telefone sai do banco em um lugar só

`findActiveEnrollmentsForDues` é a **única consulta do sistema inteiro** que carrega telefone.
Ela existe para montar o link de cobrança.

| Consulta | Telefone |
| -------- | -------- |
| `dues.ts` — vencimentos | ✅ sim, para montar o `wa.me` |
| `reports.ts` — inadimplência | ❌ não |
| `reports.ts` — pagamentos | ❌ não |
| Todas as demais do projeto | ❌ não |

Há teste verificando **as duas coisas**: que a consulta de vencimentos traz, e que as de
relatório não trazem. A segunda é a que importa — inadimplência lista pessoas, e seria natural
alguém acrescentar o contato "para facilitar".

---

## O filtro de período **não** acontece no banco

Decisão que parece errada à primeira vista e é a única correta:

```typescript
// where: { paidAt: { gte: alargado, lte: alargado } }   ← faixa generosa
// O recorte real fica em belongsToPeriod, no domínio.
```

**A regra de atribuição não é expressável em cláusula `where`.** Um pagamento referente a abril
pode ter sido pago em maio; um referente a janeiro conta em março por causa da data de corte
(RN-156 a RN-158).

Filtrar por `paidAt` perderia o primeiro. Filtrar por `referenceMonth` perderia o segundo, e
também a taxa de matrícula, que não tem mês.

O erro apareceria como **receita faltando no relatório**, sem nada indicando a causa. Tem teste
verificando que a consulta não filtra por mês de referência e que a faixa é alargada.

### A despesa é filtrada no banco, e a assimetria é correta

Ela é atribuída pela data em que o dinheiro saiu (RN-162), sem regra de competência. Não há o
que derivar, então filtrar no banco é mais barato e igualmente correto.

---

## A inadimplência inclui matrículas encerradas

```typescript
where: { branchId: { in: [...scope.allowed] } }   // sem `active: true`
```

Uma matrícula encerrada em março pode ter deixado fevereiro em aberto, e **essa dívida não some
porque o aluno saiu**. A exclusão de meses posteriores ao encerramento acontece no domínio
(RN-169), onde há data para comparar.

Tem teste verificando a ausência do filtro — sem ele, alguém "consertaria" acrescentando
`active: true` e a dívida sumiria da tela.

---

## A lista de vencimentos exclui turma e aluno inativos

O contrário do caso acima, e pelo motivo oposto: quem não está treinando não deve ser cobrado
hoje.

---

## O texto de cobrança usa a filial ativa, não a lista

```typescript
where: { branchId: scope.active }    // não `{ in: scope.allowed }`
```

Ele é editado numa filial por vez. Usar a lista permitiria ler o texto de outra unidade por
acidente de ordenação — e o dono editaria achando que muda o da unidade em que está.

---

## Onde a escrita existe, e por quê

| Módulo | Escrita | Razão |
| ------ | ------- | ----- |
| `cutoff.ts` (U3) | ❌ nenhuma | Mover a fronteira muda o que o sistema afirma garantir |
| `billing.ts` (U4) | ✅ existe | O tom da cobrança é do dono, e mudar de ideia não tem efeito retroativo |

A assimetria é deliberada e está escrita no cabeçalho dos dois arquivos.

O autor da alteração é gravado: numa escola com dois donos, saber quem mudou a frase que vai
para as famílias importa.

---

## Consultas em lote, não por linha

| Consulta | Alternativa evitada |
| -------- | ------------------- |
| `findActiveEnrollmentsForDues` | Duas idas ao banco por matrícula (aluno + turma) |
| `findMonthPaymentsFor` | Uma ida por aluno da lista de vencimentos |

A primeira é o que carrega na tela inicial do dono, no 4G da quadra.

---

## Testes

| Grupo | Exemplos |
| ----- | -------: |
| Escopo de filial | 6 |
| Projeção de contato | 3 |
| Recorte de período | 3 |
| Ausências deliberadas | 3 |

### Quatro verificações que travam decisões

| Verificação | O que impede |
| ----------- | ------------ |
| Relatório não traz telefone | Acrescentar contato "para facilitar" |
| Consulta não filtra por mês de referência | "Otimizar" movendo o recorte para o banco |
| Inadimplência sem `active: true` | Fazer a dívida do aluno que saiu desaparecer |
| Professor sem consulta desta unidade | Erosão do INV-06 na última unidade |

---

## O que não está coberto

| Item | Motivo |
| ---- | ------ |
| Consultas contra dados reais | Exigem banco — DT-04 |
| Desempenho da faixa alargada | Idem |
