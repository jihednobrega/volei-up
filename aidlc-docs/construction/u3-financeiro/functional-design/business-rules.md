# Regras de Negócio — U3 Financeiro

**Estágio**: CONSTRUCTION — Functional Design (U3)
**Gerado em**: 2026-08-01T02:15:00Z

Numeração continua a da U2, que terminou em RN-103.

---

## 1. Lançamento de pagamento

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-104** | Lançamento de pagamento | Exige matrícula, valor, data de recebimento e forma de pagamento |
| **RN-105** | Valor informado | Convertido para centavos; entrada irreconhecível é **recusada**, nunca convertida a zero |
| **RN-106** | Valor zero | Aceito — representa isenção registrada, e é distinto de mês não pago |
| **RN-107** | Valor negativo | Recusado |
| **RN-108** | `type = MONTHLY_FEE` | Mês de referência é **obrigatório** |
| **RN-109** | `type = ENROLLMENT_FEE` | Mês de referência é **ausente**, não vazio |

> **RN-106 merece leitura.** Zero e "não pago" são coisas diferentes. Um mês com pagamento de
> R$ 0,00 registrado é um mês que o dono conferiu e isentou; um mês sem pagamento algum é um mês
> em aberto. Colapsar os dois faria a lista de inadimplentes da U4 acusar quem foi isentado.

---

## 2. Situação do mês de referência ⚠️

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-110** | Situação de uma matrícula num mês | **Derivada**: soma dos pagamentos não estornados daquele mês, comparada ao valor em vigor |
| **RN-111** | Soma ≥ valor em vigor | Mês **quitado** |
| **RN-112** | Soma > zero e < valor em vigor | Mês **parcial**, com o restante informado |
| **RN-113** | Nenhum pagamento no mês | Mês **em aberto** |

### O valor em vigor é o do mês de referência, não o de hoje

A comparação da RN-110 usa `amountInForce(matrícula, primeiro dia do mês de referência)` — a
função construída na U2 (D-18).

⚠️ **Usar o valor de hoje seria um erro sutil e caro.** Se a mensalidade subiu de R$ 150,00 para
R$ 180,00 em abril, o mês de março continua devendo R$ 150,00. Comparar o pagamento de março com
o valor de abril marcaria março como parcial para sempre, e a família seria cobrada de uma
diferença que nunca existiu.

### Nenhuma dessas situações é armazenada

Todas são calculadas na leitura. Um campo gravado estaria certo no instante da gravação e
erraria em todo evento posterior — estorno, complemento, alteração de valor com vigência futura.

---

## 3. Taxa de matrícula

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-114** | Segunda taxa de matrícula na mesma matrícula | **Recusada** — a taxa é cobrada uma única vez |
| **RN-115** | Taxa registrada | Aparece no histórico do aluno separada das mensalidades |
| **RN-116** | Taxa registrada | Não altera a situação de mês algum |
| **RN-117** | Consulta de matrícula | Indica se a taxa já foi paga |

> A RN-114 existe porque a taxa **não tem mês de referência** e, por isso, escapa da verificação
> de repetição da RN-118, que é por matrícula e mês. A verificação da taxa é por tipo.

---

## 4. Pagamento repetido e estorno

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-118** | Lançamento em mês **já quitado** | **Avisa e permite confirmar** — não bloqueia |
| **RN-119** | Lançamento em mês **parcial** | Segue sem aviso; a tela informa quanto falta |
| **RN-120** | Estorno de pagamento | O lançamento **permanece visível**, marcado como estornado, com motivo e data |
| **RN-121** | Pagamento estornado | Sai de toda somatória, mas continua no histórico |

### Por que a RN-119 não avisa

Com pagamento parcial aceito (Q1=A), o complemento é **rotina**. Um aviso que aparece na operação
normal deixa de ser aviso: o dono aprende a confirmar sem ler, e no dia do lançamento realmente
duplicado ele confirma do mesmo jeito.

O aviso fica reservado ao caso que merece atenção — o mês que já está quitado.

### Por que não existe exclusão de pagamento

Mesmo princípio da RN-61, que impede excluir aluno com histórico financeiro:

> **Um total que o cliente já conferiu não pode mudar depois de conferido.**

Com exclusão, o relatório de março muda em abril e ninguém consegue explicar por quê. Com
estorno, o relatório de março continua igual e a correção aparece como um evento datado.

---

## 5. Despesas

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-122** | Lançamento de despesa | Exige descrição, valor, data e categoria |
| **RN-123** | Valor da despesa | Mesmas regras monetárias do pagamento (RN-105, RN-107) |
| **RN-124** | Despesa | Pertence sempre a uma unidade; não existe despesa sem unidade |
| **RN-125** | Edição de despesa | Permitida — despesa não compõe cobrança de terceiros |
| **RN-126** | Exclusão de despesa | Permitida, com registro em auditoria |
| **RN-127** | Despesa lançada | Entra no resultado do período pela data em que o dinheiro saiu |
| **RN-128** | Categoria da despesa | Obrigatória; não há despesa sem categoria |

### Por que despesa pode ser editada e excluída, e pagamento não

Assimetria deliberada, e vale registrar o critério:

| | Pagamento | Despesa |
| --- | --- | --- |
| Terceiro afetado | A família, que pode questionar | Ninguém |
| Consequência do erro | Cobrança indevida ou crédito indevido | Resultado do mês do próprio dono |
| Correção | Estorno, preservando o histórico | Edição direta |

O rigor do pagamento existe para proteger a relação com quem paga. A despesa é a contabilidade
do dono consigo mesmo.

---

## 6. Categorias de despesa

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-129** | Instalação da unidade | Quatro categorias iniciais são criadas |
| **RN-130** | Nome de categoria | Único dentro da unidade, sem diferenciar maiúsculas |
| **RN-131** | Categoria com despesa lançada | **Não pode ser excluída**. Apenas inativada |
| **RN-132** | Categoria inativada | Some da seleção de novas despesas; as antigas continuam exibindo-a |

> A RN-131 evita despesas órfãs — lançamentos apontando para uma categoria que deixou de existir,
> que apareceriam no relatório sem classificação e sem explicação.

---

## 7. Data de corte ⚠️

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-133** | Data de corte | Registro único, gravado na entrada em produção |
| **RN-134** | Alteração da data de corte | **Não existe pela interface**; exige intervenção técnica |
| **RN-135** | Pagamento com mês de referência anterior à data de corte | **Avisa e permite**; o lançamento fica marcado como anterior ao corte |

### A condição que a RN-135 carrega

Permitir o lançamento retroativo sem marcá-lo corroeria o INV-07: o relatório passaria a misturar
o período que o sistema garante com o que ele não garante.

A marcação é **derivada**, não um campo: um pagamento é anterior ao corte se o mês de referência
dele é anterior à data de corte. Não há o que gravar nem o que manter em sincronia.

### Por que não bloquear

Uma família acerta em maio uma pendência de março, que estava na planilha. Sem onde registrar, o
dono volta para a planilha — que é exatamente o que o sistema veio substituir.

---

## 8. Escopo por unidade

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-136** | Toda consulta financeira | Recebe `BranchScope`; consulta sem escopo não compila |
| **RN-137** | Pagamento e matrícula | Devem pertencer à mesma unidade |
| **RN-138** | Papel professor | Não alcança nenhuma consulta, ação ou tela desta unidade |

---

## 9. Cenários de erro

| Situação | Resposta ao dono |
| -------- | ---------------- |
| Valor irreconhecível | "Não entendi este valor. Use apenas números, como 180,00." |
| Matrícula de outra unidade | "Matrícula não encontrada." — mesma resposta de inexistente |
| Segunda taxa de matrícula | "A taxa de matrícula deste aluno já foi registrada em [data]." |
| Mês já quitado | Aviso com o pagamento existente e opção de confirmar |
| Mês anterior ao corte | Aviso explicando que o período é anterior ao início do sistema |
| Categoria em uso, exclusão | "Esta categoria tem despesas lançadas. Ela pode ser desativada." |

---

## 10. Casos de borda

| Caso | Tratamento |
| ---- | ---------- |
| Aluno com duas matrículas | O dono escolhe a matrícula; a tela mostra turma e valor de cada uma |
| Matrícula encerrada | Aceita pagamento — meses anteriores ao encerramento podem estar em aberto |
| Aluno inativado | Idem; o histórico continua acessível (US-06) |
| Mensalidade alterada com vigência futura | A situação de cada mês usa o valor vigente **naquele mês** |
| Pagamento estornado e relançado | Ambos aparecem no histórico; só o segundo entra na soma |
| Mês de referência futuro | Aceito — pagamento adiantado é prática comum |

---

## 11. Rastreabilidade

| História | Regras |
| -------- | ------ |
| US-06 Histórico do aluno | RN-115, RN-117, RN-120, RN-121 |
| US-11 Taxa de matrícula | RN-109, RN-114 a RN-117 |
| **US-14 Lançar pagamento** | RN-104 a RN-113, RN-118 a RN-121, RN-135 a RN-137 |
| US-15 Despesas | RN-122 a RN-132 |
