# Plano de Functional Design — U4 Cobrança e Relatórios

**Estágio**: CONSTRUCTION — Functional Design
**Unidade**: U4 Cobrança e Relatórios
**Gerado em**: 2026-08-01T21:00:00Z

---

## 1. Contexto da unidade

| | |
| --- | --- |
| **Objetivo** | Transformar os dados registrados em decisão de gestão |
| **Histórias** | US-16, US-17, US-18 |
| **Histórias críticas** | **Todas as três** |
| **Componentes** | C-11 Cobrança · C-12 Relatórios |
| **Produção** | ✅ Entrega final |

### O que muda de natureza aqui

Cada unidade mudou o tipo de dano possível:

| Unidade | Um erro produzia |
| ------- | ---------------- |
| U1, U2 | Uma tela confusa |
| U3 | Um número errado num relatório |
| **U4** | **Uma mensagem de cobrança enviada à pessoa errada** |

A U4 é a primeira que **fala com terceiros**. Um engano no destinatário não é um bug: é uma
cobrança chegando no WhatsApp de alguém que não devia recebê-la, com valor e nome de aluno.

### Contratos herdados

| # | Contrato | Origem |
| - | -------- | ------ |
| 1 | Dinheiro é inteiro em centavos | INV-04 |
| 2 | Nenhuma função de domínio lê o relógio | D-02 |
| 3 | Datas resolvidas no fuso `America/Sao_Paulo` | INV-05 |
| 4 | Toda consulta operacional recebe `BranchScope` | INV-08 |
| 5 | O professor não alcança nada desta unidade | INV-06 |
| 6 | Dado financeiro nunca vem de cache | D-09 |
| 7 | **Situação de pagamento é derivada, nunca gravada** | D-22, RN-110 |
| 8 | Relatórios partem da data de corte | INV-07 |

### O que a U4 consome da U3, sem recalcular

`settlementOf` · `firstOpenMonth` · `totalReceived` · `totalSpent` · `periodResult`

Se precisar de variação, a função volta para a camada de domínio da U3 — não é reimplementada
aqui.

---

## 2. Passos

### Step 1 — Contexto e fronteiras

- [x] Ler a seção U4 do `unit-of-work.md` e as três histórias
- [x] Mapear o que já existe em `domain/payment.ts` e o que falta
- [x] Delimitar o que **não** entra: portal do aluno, envio automático, integração paga

### Step 2 — Modelo de domínio

- [x] Vencimentos do dia — derivação a partir de `dueDay` e do fuso da escola
- [x] Resolução do destinatário da cobrança
- [x] Inadimplência — matrícula, mês e situação
- [x] Receita por turma no período
- [x] Comparação entre períodos
- [x] Nenhuma entidade nova prevista — confirmar durante o desenho

### Step 3 — Regras de negócio

- [x] Regras de vencimento (RN-139 em diante)
- [x] Regras de destinatário e mensagem
- [x] Regras de inadimplência, incluindo isentos e matrículas encerradas
- [x] Regras de relatório e recorte de período
- [x] Regras de escopo de filial aplicadas aos relatórios

### Step 4 — Propriedades verificáveis

- [x] Isento nunca aparece em vencimento nem em inadimplência
- [x] Matrícula encerrada não gera pendência posterior ao encerramento
- [x] Receita por turma = soma dos pagamentos, nunca preço de tabela × alunos
- [x] Soma das receitas por turma = receita total do período
- [x] Nenhum relatório considera lançamento anterior à data de corte

### Step 5 — Fluxos críticos

- [x] Vencimento do dia → aviso → WhatsApp aberto com mensagem pronta
- [x] "Quanto a turma X gerou este mês?" em menos de um minuto
- [x] Consulta de inadimplência a partir da tela inicial

### Step 6 — Artefatos

- [x] `aidlc-docs/construction/u4-cobranca-e-relatorios/functional-design/domain-entities.md`
- [x] `.../functional-design/business-rules.md`
- [x] `.../functional-design/business-logic-model.md`
- [x] `.../functional-design/frontend-components.md`

---

## 3. Perguntas

Responda preenchendo a letra após cada `[Answer]:`. Se nenhuma opção servir, escolha a última e
descreva.

**Legenda**: 🔵 = a resposta descreve como a **escola funciona**, não como o sistema deveria
funcionar — vale confirmar com o cliente. ⚠️ = maior risco desta unidade.

---

## Question 1 — Texto da mensagem de cobrança ⚠️ 🔵

O sistema abre o WhatsApp com a mensagem pronta. Ela chega para a família em nome da escola.

A) **Curta e neutra** — "Olá! Passando para lembrar da mensalidade do Joãozinho, no valor de
R$ 150,00, com vencimento hoje. Qualquer dúvida, estou à disposição."

B) **Curta, sem valor** — só o lembrete de que hoje é o vencimento; o valor fica para a conversa

C) **O dono escreve o texto** uma vez, nas configurações, e o sistema preenche nome, valor e data

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> **Recomendação: C**, com a opção A como texto inicial já preenchido.
>
> O tom de cobrança é do dono, não meu. Ele conhece as famílias, sabe o que soa natural na
> escola dele, e uma frase que soe errada é o tipo de coisa que desgasta relação — o oposto do
> que o recurso pretende.
>
> Com o texto de A já lá, ele não precisa escrever nada para começar a usar.
>
> ⚠️ **Isto precisa passar pelo cliente antes de virar código.** Nenhuma das opções é decisão
> técnica; todas são decisão de relacionamento.

---

## Question 2 — Destinatário quando há responsável e o aluno é adulto ⚠️

A US-16 define: menor de idade → responsável; adulto **sem responsável cadastrado** → o próprio
aluno.

Falta o caso do meio: aluno **maior de 18 anos que tem responsável cadastrado** — situação
comum, já que a RN-60 mantém o responsável depois do aniversário.

A) **Responsável**, sempre que existir — quem paga costuma continuar sendo ele

B) **O próprio aluno**, por ser adulto; o responsável só entra se o aluno não tiver contato

C) **O dono escolhe** no momento do aviso, com os dois contatos na tela

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.**
>
> A RN-60 já registra a razão: o responsável permanece porque a relação financeira costuma
> continuar. Quem paga é quem deve receber a cobrança.
>
> A opção B mandaria a cobrança para o aluno de 18 anos enquanto o pai continua pagando — e o
> pai descobriria pelo filho.
>
> A opção C parece prudente e custa um toque em **toda** cobrança, para resolver um caso que
> quase sempre tem a mesma resposta.

---

## Question 3 — Isento e inadimplência

Matrícula com valor zero é isenção registrada (RN-106). Ela não aparece em vencimentos nem em
inadimplência (US-16, US-18).

E se o valor for zero **só em alguns meses** — bolsa temporária, mês de férias?

A) A regra é **por mês**: o mês com valor em vigor zero não gera cobrança nem pendência; os
demais, sim

B) A regra é **por matrícula**: se o valor corrente é zero, a matrícula inteira sai da cobrança

C) Isenção temporária não existe na escola — quando é isento, é sempre

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.**
>
> É consequência direta da D-22: a situação já é derivada mês a mês, comparando com o valor em
> vigor **naquele** mês. Aplicar a isenção por mês não acrescenta mecanismo — usa o que já
> existe.
>
> A opção B criaria uma inconsistência: um aluno isento em julho apareceria como em dia em
> agosto pelo cálculo de situação, mas fora da cobrança pela regra da matrícula.

---

## Question 4 — A partir de quando um mês é inadimplência

A US-18 diz "a data de vencimento daquele mês já passou". Falta definir a fronteira.

A) **No dia seguinte ao vencimento** — venceu dia 10, é pendente a partir do dia 11

B) **No próprio dia do vencimento**, se ainda não houver pagamento registrado

C) **Com prazo de tolerância** de alguns dias, configurável pelo dono

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.**
>
> No dia do vencimento a pessoa ainda tem o dia inteiro para pagar. Marcá-la como inadimplente às
> 8h da manhã do próprio dia é injusto e produziria uma lista que o dono aprenderia a
> desconsiderar.
>
> A opção C acrescenta configuração para um problema que a opção A já resolve, e configuração
> pouco usada é lugar onde erro se esconde.

---

## Question 5 — O que "receita por turma" soma

O critério de conclusão da U4 é explícito: **valores efetivamente recebidos, não preço de
tabela**. Falta definir por qual data o pagamento entra no período.

A) Pela **data do recebimento** (`paidAt`) — o dinheiro entrou em março, conta em março

B) Pelo **mês de referência** — a mensalidade de março conta em março, mesmo paga em maio

C) **As duas visões**, com o dono escolhendo o recorte no relatório

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: A** para o MVP.
>
> É a visão de caixa, que responde à pergunta que o dono de fato faz: *quanto entrou este mês*.
> É também o que ele consegue conferir contra o extrato bancário.
>
> A opção B é a visão de competência — mais correta contabilmente e mais difícil de explicar a
> quem vem de uma planilha. Um relatório que o cliente não consegue conferir é um relatório em
> que ele não confia.
>
> A opção C é a resposta certa daqui a um ano, não agora: dobra a superfície de teste e obriga o
> dono a entender a diferença antes de escolher.

---

## Question 6 — Comparação entre meses 🔵

O escopo pede três recortes: mês fechado, intervalo personalizado e **comparação entre meses**.
Qual comparação é útil na prática?

A) **Mês atual contra o anterior**, lado a lado — receita, despesa e resultado

B) **Últimos seis meses** em sequência, para enxergar tendência

C) **Dois meses escolhidos pelo dono**, quaisquer

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.**
>
> É a comparação que ele faria de cabeça, e cabe na tela do celular sem rolagem lateral. As
> outras duas exigem gráfico ou tabela larga — no aparelho, viram rolagem, e rolagem numa tela
> de números é onde a leitura se perde.
>
> A opção B fica natural quando houver seis meses de dados. Hoje não há nenhum.

---

## Question 7 — Isentos no relatório

O escopo pede "contagem de alunos isentos".

A) Um **número** no relatório — "3 alunos isentos"

B) O número **e a lista** de quem são

C) O número, a lista, e **quanto deixou de ser arrecadado** com as isenções

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.**
>
> O número sozinho não permite ação. A lista responde à pergunta seguinte — "quem?" — sem outro
> toque.
>
> A opção C parece informativa e é enganosa: "deixou de arrecadar" pressupõe que o aluno pagaria
> se não fosse isento, o que muitas vezes é falso — ele simplesmente não estaria na escola. Um
> número que induz à conclusão errada é pior que número nenhum.

---

## Question 8 — Tela inicial na entrega final

A tela inicial do dono foi crescendo: atalhos na U1, lançamento na U3, e agora vencimentos e
inadimplência.

A) **Vencimentos de hoje** em primeiro, depois o atalho de lançamento, depois o resto

B) **Atalho de lançamento** em primeiro, porque é a ação mais frequente

C) **Resumo do mês** em primeiro — receita, despesa e resultado —, depois vencimentos

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.**
>
> Vencimentos do dia é a única coisa da tela que **muda todo dia e exige ação hoje**. Atalho não
> muda, e o resumo do mês é consulta, não tarefa.
>
> A opção C coloca em primeiro o que ele olha uma vez por semana, empurrando para baixo o que ele
> precisa ver diariamente.

---

## Question 9 — Aluno sem telefone cadastrado

O telefone do aluno é opcional (RN-56), e o do responsável só é obrigatório para menores. Um
aluno adulto pode não ter contato algum.

A) O aviso aparece **desabilitado**, com a explicação de que falta o contato

B) O aviso **não aparece** para essa matrícula

C) O aviso aparece e leva à **ficha do aluno**, para o dono cadastrar o telefone na hora

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> **Recomendação: C.**
>
> É o caso raro em que oferecer o caminho vale mais que esconder o controle — diferente do
> seletor de dias da U2 (D-16), aqui **há uma ação útil a tomar**, e ela está a um toque.
>
> A opção B esconderia a matrícula da lista de vencimentos, e o dono não saberia que precisa
> cobrar aquele aluno.

---

## 4. Rastreabilidade

| História | Passos |
| -------- | ------ |
| US-16 Vencimentos e aviso | 2, 3, 4, 5, 6 |
| US-17 Receita e resultado | 2, 3, 4, 5, 6 |
| US-18 Inadimplência | 2, 3, 4, 6 |

---

## 5. Fora do escopo

| Item | Registro |
| ---- | -------- |
| Envio automático de mensagem | Fora do MVP — exige API paga do WhatsApp |
| Portal do aluno ou do responsável | Cliente adiou explicitamente |
| Reconstrução de períodos anteriores à data de corte | INV-07 |
| Exportação para planilha ou PDF | Não pedido |

O aviso é um **link `wa.me`** que abre o WhatsApp do próprio dono com a mensagem pronta. Quem
envia é ele — o sistema não fala com ninguém sozinho.

