# Resumo do Domínio — U3 Financeiro

**Estágio**: CONSTRUCTION — Code Generation, Steps 1 a 6
**Gerado em**: 2026-08-01T03:30:00Z

---

## Arquivos

| Arquivo | Conteúdo |
| ------- | -------- |
| `prisma/schema.prisma` | 4 modelos novos, 2 enums novos, `REVERSE` em `AuditAction` |
| `prisma/seed.ts` | **Criado** — não existia, apesar de referenciado |
| `src/lib/domain/payment.ts` | 13 funções puras |
| `src/lib/domain/expense.ts` | 3 funções puras |
| `src/lib/domain/generators.ts` | 5 geradores novos |
| `src/lib/domain/payment.test.ts` | 34 exemplos, 6 propriedades |
| `src/lib/domain/expense.test.ts` | 9 exemplos, 2 propriedades |

---

## Uma falha da U1 corrigida aqui

`package.json` referenciava `prisma/seed.ts` em dois lugares — o script `db:seed` e o campo
`prisma.seed` — e **o arquivo não existia**.

Consequências que estavam esperando o dia da implantação:

- `pnpm db:seed` falharia
- a **RN-46** (filial padrão criada na instalação) nunca teve implementação
- o primeiro dono não teria como ser criado

O arquivo criado é **idempotente**: `upsert` nas categorias, verificação de existência na filial,
no dono e na data de corte. Isso não é zelo excessivo — ele roda em implantação, e uma segunda
execução acidental sobre produção não pode redefinir a senha do dono.

---

## O que **não** existe no esquema

**Nenhuma coluna de situação de pagamento.**

Quitado, parcial e em aberto são derivados por `settlementOf` (RN-110). Uma coluna `status`
estaria correta no instante da gravação e erraria depois de todo evento posterior: um estorno,
um complemento, uma alteração de mensalidade com vigência no mês seguinte.

Ela mostraria "pago" num mês que voltou a ficar em aberto — e o dono descobriria pela reclamação
da família, não pelo sistema.

Está registrado como a nona restrição herdada do plano, e é a mais fácil de violar por atalho.

---

## As duas armadilhas do `settlementOf`

### 1. O valor comparado é o do mês de referência

```typescript
settlementOf(pagamentosDeMarço, amountInForce(matrícula, 1º de março))
//                                                        ^^^^^^^^^^
//                                              nunca "hoje"
```

Se a mensalidade subiu de R$ 150,00 para R$ 180,00 em abril, **março continua devendo
R$ 150,00**. Comparar março com o valor de abril marcaria março como parcial para sempre, e a
família seria cobrada de uma diferença que nunca existiu.

**Coberto pela propriedade P-06**, que varia os valores para que o engano mude o resultado. Um
teste de exemplo com dados fixos passaria sem notar.

### 2. A ordem dos ramos

`OPEN` é decidido **antes** da comparação numérica.

Sem isso, uma matrícula isenta — valor em vigor zero (RN-78) — e sem pagamento algum satisfaria
`0 >= 0` e seria classificada como quitada. Um mês em aberto sumiria da lista de pendências por
aritmética.

**Coberto por exemplo dedicado** e pelo cenário `exempt` do gerador `settlementScenario`.

---

## Zero e "não pago" são coisas diferentes

| Estado | Significado |
| ------ | ----------- |
| Pagamento de R$ 0,00 registrado | O dono conferiu e isentou (RN-106) |
| Nenhum pagamento | Mês em aberto |

Colapsar os dois faria a lista de inadimplentes da U4 acusar quem foi isentado.

---

## A taxa de matrícula escapa da verificação de repetição

A verificação da RN-118 é por matrícula **e mês de referência**. A taxa não tem mês (RN-109),
então ela escaparia por construção.

`hasEnrollmentFee` verifica por **tipo**, não por mês. E uma taxa estornada não conta: se o dono
estornou, ela pode ser lançada de novo.

---

## Anterior ao corte é decidido por mês, não por dia

Um pagamento referente a março com data de corte em 15 de março **é anterior ao corte**: março
inteiro ficou na planilha.

Derivado, não armazenado — não há campo a manter em sincronia, e a resposta muda sozinha se a
data de corte for corrigida.

---

## Geradores novos (PBT-07)

| Gerador | O que ele encontra |
| ------- | ------------------ |
| `paymentSet` | Estornos misturados aos ativos — pega a soma que inclui estorno |
| `settlementScenario` | Os quatro casos, **incluindo `exempt`** — pega a inversão dos ramos |
| `amountHistory` | Dois meses com valores diferentes — pega o erro do valor de hoje |
| `expenseSet` | Categorias variadas |
| `referenceMonthAroundCutoff` | Antes, **no mesmo mês** e depois do corte |

O caso `exempt` e o caso `same` não são preenchimento: cada um existe para pegar um erro
específico descrito acima.

---

## Testes

| Arquivo | Exemplos | Propriedades |
| ------- | -------: | -----------: |
| `payment.test.ts` | 34 | 6 |
| `expense.test.ts` | 9 | 2 |

### Três verificações que travam decisões

| Verificação | O que impede |
| ----------- | ------------ |
| Isenta sem pagamento continua `OPEN` | Reordenar os ramos de `settlementOf` |
| `firstOpenMonth` usa o valor de cada mês | Simplificar para um valor único |
| `periodResult` devolve negativo | Um "conserto" que trunca o prejuízo em zero |

---

## O que não está coberto

| Item | Motivo |
| ---- | ------ |
| Migração versionada | Exige banco provisionado — Build and Test |
| Cobertura de 100% verificada | Exige execução — Build and Test |

⚠️ **Nada foi compilado nem executado.** `node_modules` continua ausente.
