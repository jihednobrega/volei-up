# Resumo das Ações — U3 Financeiro

**Estágio**: CONSTRUCTION — Code Generation, Steps 10 a 12
**Gerado em**: 2026-08-01T04:30:00Z

---

## Arquivos

| Arquivo | Ações |
| ------- | ----: |
| `src/lib/schemas/payment.ts` | — |
| `src/lib/schemas/expense.ts` | — |
| `src/lib/actions/payments.ts` | 7 |
| `src/lib/actions/expenses.ts` | 9 |
| `src/lib/schemas/u3-schemas.test.ts` | 24 exemplos, 2 propriedades |

**Alterado**: `src/lib/actions/enrollments.ts` — correção de defeito da U2, abaixo.

---

## ⚠️ Defeito encontrado na U2, em código já aprovado

`enrollStudentAction` e `changeEnrollmentAmountAction` passavam o valor monetário **direto do
formulário para o schema**:

```typescript
monthlyAmount: formData.get('monthlyAmount')   // "180,00"
```

O `AmountField` envia texto no formato brasileiro. `z.coerce.number()` aplica `Number("180,00")`,
que é `NaN`.

**Consequência**: a matrícula falharia com "Verifique os dados informados" **sempre que o valor
tivesse centavos** — ou seja, sempre, já que o campo formata a sugestão da tabela como `180,00`.

A funcionalidade central da U2 estava quebrada, e nenhum teste pegava: os testes de schema
alimentavam números, e os de componente não chegavam à ação.

### Correção

Ambas as ações agora convertem com `parseCents` antes de validar, como `setClassPricesAction` já
fazia — e recusam entrada irreconhecível **sem convertê-la em zero** (RN-39).

### Teste de regressão

Em `u3-schemas.test.ts`, fixando os dois lados do contrato:

```typescript
it('o schema não entende o texto brasileiro do AmountField', ...)
it('o schema aceita o resultado de parseCents', ...)
```

Mais uma propriedade que atravessa a fronteira com qualquer entrada válida.

**Nota honesta**: este defeito só apareceu porque a U3 repetiu o mesmo caminho e eu comparei com
`setClassPricesAction`. Ele teria sido pego na primeira execução de teste ponta a ponta — que
ainda não aconteceu, porque nada foi executado até agora.

---

## Os dois avisos voltam como sucesso

```typescript
return success<CutoffWarning>({ kind: 'BEFORE_CUTOFF', referenceMonth, cutoffDate })
return success<SettledWarning>({ kind: 'ALREADY_SETTLED', referenceMonth, ... })
```

Mesmo padrão da RN-83 na matrícula. Nada deu errado — o dono precisa decidir.

Devolver como falha faria a interface tratar aviso como erro, e o caminho natural do
desenvolvedor seguinte seria bloquear — quebrando o complemento de pagamento parcial e o acerto
de pendência antiga.

---

## O aviso de mês quitado **não** dispara em mês parcial

```typescript
if (settlementOf(existing, inForce) === 'SETTLED') { ... }
```

Com pagamento parcial aceito (Q1=A), o complemento é **rotina**. Avisar nele transformaria o
aviso em ruído: o dono aprenderia a confirmar sem ler, e confirmaria do mesmo jeito no dia do
lançamento realmente duplicado.

O que falta continua na tela como **informação**, sem etapa de confirmação.

---

## A ordem das verificações em `recordPaymentAction`

| # | Verificação | Regra | Efeito |
| - | ----------- | ----- | ------ |
| 1 | Matrícula da filial | RN-137 | Impede |
| 2 | Taxa já registrada | RN-114 | **Impede** |
| 3 | Anterior à data de corte | RN-135 | Avisa |
| 4 | Mês já quitado | RN-118 | Avisa |

A que **impede** vem antes das que **avisam**: não faz sentido perguntar ao dono se quer
confirmar um lançamento que será recusado de qualquer forma.

E o corte vem antes da quitação porque é mais estrutural — se o mês nem deveria estar no sistema,
discutir se está quitado é secundário.

---

## Sem data de corte registrada, não há aviso

```typescript
if (cutoff !== null && isBeforeCutoff(month, cutoff)) { ... }
```

Estado normal em homologação e antes da entrada em produção. O lançamento simplesmente segue —
o sistema não inventa uma fronteira que ainda não existe.

---

## `monthlySettlementAction` avalia cada mês com o valor daquele mês

```typescript
const inForce = amountInForce(enrollment, month)
```

Dentro do laço, com `month` variando. Um único valor calculado fora do laço é o erro mais caro
da unidade: se a mensalidade subiu em abril, março passaria a constar como parcial para sempre.

Coberto pela propriedade P-06 na camada de domínio.

---

## O estorno usa ação de auditoria própria

`REVERSE`, não `UPDATE`. No registro de auditoria, "estornou" e "alterou" respondem a perguntas
diferentes seis meses depois.

---

## A receita do período descarta estornos

`periodSummaryAction` usa `totalReceived`, que filtra os estornados. Somar a lista crua inflaria
a receita — e é justamente esse o número que o cliente confere.

---

## Testes

| Grupo | Exemplos | Propriedades |
| ----- | -------: | -----------: |
| `paymentSchema` | 8 | — |
| Fronteira texto → centavos | 3 | 1 |
| `reversePaymentSchema` | 2 | — |
| Despesa e categoria | 8 | 1 |
| **Total** | **21** | **2** |

### Quatro verificações que travam decisões

| Verificação | O que impede |
| ----------- | ------------ |
| Taxa com mês é **recusada**, não descartada | A taxa quitar uma mensalidade que ninguém pagou |
| O schema não aceita texto brasileiro | O defeito da U2 voltar por outro caminho |
| As duas confirmações vêm falsas por padrão | Um formulário pular os avisos por omissão |
| Motivo de estorno recusa "x" | Um campo obrigatório virar opcional com etapa extra |

---

## O que não está coberto

| Item | Motivo |
| ---- | ------ |
| Cenários de erro das ações | Exigem banco e sessão — Build and Test |
| Aviso de quitação ponta a ponta | Idem |

A lógica por trás dos dois já tem propriedade verificada na camada de domínio.

⚠️ **Nada foi compilado nem executado.**
