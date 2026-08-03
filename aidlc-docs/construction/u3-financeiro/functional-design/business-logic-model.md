# Modelo de Lógica de Negócio — U3 Financeiro

**Estágio**: CONSTRUCTION — Functional Design (U3)
**Gerado em**: 2026-08-01T02:15:00Z

---

## 1. Funções puras do domínio

Camada `src/lib/domain/`. Sem E/S, sem leitura de relógio — a data de referência é sempre
parâmetro (D-02).

### `payment.ts`

| Função | Entrada | Saída | Regra |
| ------ | ------- | ----- | ----- |
| `settlementOf` | pagamentos do mês, valor em vigor | `SETTLED` \| `PARTIAL` \| `OPEN` | RN-110 a RN-113 |
| `remainingFor` | pagamentos do mês, valor em vigor | centavos | RN-112 |
| `isReversed` | pagamento | booleano | RN-121 |
| `activePayments` | lista de pagamentos | lista sem estornados | RN-121 |
| `totalReceived` | lista de pagamentos | centavos | INV-04 |
| `requiresReferenceMonth` | tipo | booleano | RN-108, RN-109 |
| `isBeforeCutoff` | mês de referência, data de corte | booleano | RN-135 |
| `hasEnrollmentFee` | pagamentos da matrícula | booleano | RN-114 |
| `firstOpenMonth` | matrícula, pagamentos, referência | mês ou nulo | Q2=B |

### `expense.ts`

| Função | Entrada | Saída | Regra |
| ------ | ------- | ----- | ----- |
| `totalSpent` | lista de despesas | centavos | INV-04 |
| `periodResult` | receitas, despesas | centavos, pode ser negativo | US-15 |
| `groupByCategory` | despesas | mapa categoria → total | US-15 |

---

## 2. A função central: `settlementOf`

É o coração da unidade. Tudo o que a U4 fará — lista de inadimplentes, aviso de vencimento,
relatório — depende dela estar certa.

```text
entrada:  pagamentos do mês (já filtrados por matrícula e mês de referência)
          valor em vigor NAQUELE MÊS
saída:    SETTLED | PARTIAL | OPEN

  soma <- totalReceived(activePayments(pagamentos))

  se pagamentos ativos = vazio      -> OPEN
  se soma >= valorEmVigor           -> SETTLED
  senão                             -> PARTIAL
```

### O parâmetro que é fácil errar ⚠️

`valorEmVigor` deve vir de `amountInForce(matrícula, primeiro dia do mês de referência)`.

**Não** o valor de hoje. Se a mensalidade subiu de R$ 150,00 para R$ 180,00 em abril, março
continua devendo R$ 150,00. Comparar março com o valor de abril marcaria março como parcial para
sempre, e a família seria cobrada de uma diferença que nunca existiu.

Esse é o tipo de erro que não aparece em teste com dados fixos — só aparece quando alguém altera
um valor e olha o mês anterior. Vai ter propriedade cobrindo isso.

### Ordem dos ramos

`OPEN` é verificado **antes** da comparação numérica. Sem isso, uma matrícula isenta (valor em
vigor zero) e sem pagamento algum cairia em `soma >= 0` e seria classificada como quitada — um
mês em aberto virando pago por aritmética.

---

## 3. Fluxo crítico — lançar pagamento (US-14)

Três toques a partir da tela inicial.

```text
TELA INICIAL
   |
   | toque 1: "Lançar pagamento"
   v
BUSCA DE ALUNO                              (Q11=A)
   | digita parte do nome; a lista filtra
   | toque 2: toca no aluno
   v
LANCAMENTO
   | matricula ..... unica -> ja selecionada
   |                 duas  -> escolhe (US-14, cenario 6)
   | mes ........... primeiro em aberto, sugerido    (Q2=B)
   | valor ......... valor em vigor daquele mes, editavel
   | data .......... hoje, editavel                  (Q7=A)
   | forma ......... ultima usada como padrao
   |
   | toque 3: "Confirmar"
   v
   +-- mes ja quitado?        -> aviso, confirma     (RN-118)
   +-- mes anterior ao corte? -> aviso, confirma     (RN-135)
   +-- caso normal            -> grava
```

### Onde os toques podem escapar

| Situação | Toques | Aceitável |
| -------- | -----: | --------- |
| Aluno com uma matrícula, mês em aberto, valor de tabela | 3 | ✅ meta |
| Aluno com duas matrículas | 4 | ✅ inevitável — a escolha é informação que só o dono tem |
| Mês já quitado | 4 | ✅ o toque extra é o aviso, e é o ponto dele |
| Valor diferente do sugerido | 3 + digitação | ✅ |

### O que já vem preenchido, e por quê

| Campo | Padrão | Motivo |
| ----- | ------ | ------ |
| Mês de referência | Primeiro em aberto | Quem para o dono na quadra costuma ser quem está atrasado |
| Valor | Valor em vigor no mês sugerido | Caso mais comum |
| Data | Hoje | Recebimento e lançamento coincidem na maioria das vezes |
| Forma | Última usada | A escola tende a receber sempre do mesmo jeito |

---

## 4. Fluxo — estornar pagamento

```text
HISTORICO DO ALUNO  ou  DETALHE DA MATRICULA
   |
   | toca no pagamento -> "Estornar"
   v
CONFIRMACAO
   | mostra valor, data, mes de referencia
   | exige MOTIVO (texto livre, obrigatorio)
   v
   grava reversedAt e reversalReason
   |
   +-- o lancamento CONTINUA visivel, marcado
   +-- sai de toda somatoria                        (RN-121)
   +-- a situacao do mes volta a ser derivada e muda sozinha
```

O motivo é obrigatório porque é o que responde, seis meses depois, à pergunta "por que este
pagamento foi estornado". Sem ele, o registro preservado não explica nada.

---

## 5. Fluxo — histórico do aluno (US-06)

```text
FICHA DO ALUNO
   |
   +-- matriculas ATIVAS
   |     +-- por mes: situacao derivada e pagamentos
   |
   +-- matriculas ENCERRADAS                        (US-06)
   |     +-- idem, somente leitura
   |
   +-- taxa de matricula, separada                  (RN-115)
```

Inclui matrículas encerradas por exigência da história: o dono precisa responder sobre cobranças
antigas, e o aluno pode ter trocado de turma.

---

## 6. Propriedades verificáveis

Serão testadas com `fast-check`, seguindo o PBT-02 e PBT-07 já estabelecidos.

| # | Propriedade | Por que importa |
| - | ----------- | --------------- |
| P-01 | Para qualquer conjunto de pagamentos, `totalReceived` = soma exata, sem desvio de centavos | US-14, critério de aceite |
| P-02 | `settlementOf` = `SETTLED` ⟺ soma dos ativos ≥ valor em vigor | RN-111 |
| P-03 | `settlementOf` = `OPEN` ⟺ não há pagamento ativo, **inclusive com valor em vigor zero** | Ordem dos ramos |
| P-04 | Estornar um pagamento nunca aumenta o total recebido | RN-121 |
| P-05 | `remainingFor` ≥ 0 sempre, e = 0 quando quitado | RN-112 |
| P-06 | Situação de um mês não muda ao alterar o valor **de outro** mês | Parâmetro de `amountInForce` |
| P-07 | `periodResult` = receitas − despesas, em centavos, podendo ser negativo | US-15 |
| P-08 | Nenhuma projeção desta unidade contém campo financeiro alcançável pelo professor | INV-06 |

### P-06 é a que eu mais quero

É a propriedade que pega o erro descrito na seção 2 — usar o valor de hoje em vez do valor do mês
de referência. Um teste de exemplo com dados fixos passaria sem notar.

---

## 7. Geradores necessários (PBT-07)

Acrescentados a `src/lib/domain/generators.ts`:

| Gerador | Produz |
| ------- | ------ |
| `paymentSet` | Conjunto de pagamentos de uma matrícula, com estornados misturados |
| `settlementScenario` | Pagamentos + valor em vigor, cobrindo quitado, parcial, em aberto e isento |
| `amountHistory` | Matrícula com alteração de valor e um mês antes e outro depois da vigência |
| `expenseSet` | Despesas com categorias variadas |
| `referenceMonthAroundCutoff` | Meses imediatamente antes, igual e depois da data de corte |

---

## 8. Fronteiras com outras unidades

| Consome da U2 | Como |
| ------------- | ---- |
| `amountInForce` | Valor em vigor no mês de referência |
| `Enrollment` | Vínculo do pagamento |
| `BranchScope` | Escopo de toda consulta |

| Entrega para a U4 | O quê |
| ----------------- | ----- |
| `settlementOf` | Base da lista de inadimplentes |
| `firstOpenMonth` | Base do aviso de vencimento |
| `totalReceived`, `totalSpent`, `periodResult` | Base dos relatórios |

A U4 **não** recalculará nada disso. Se ela precisar de uma variação, a função vem para cá.
