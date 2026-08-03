# Perguntas de Esclarecimento — Functional Design U4

**Gerado em**: 2026-08-01T21:20:00Z

As nove respostas são coerentes entre si. **A Q5 = B**, porém, entra em conflito com três coisas
que já existem no sistema — e nenhuma delas é opinião minha sobre a sua escolha.

Você optou pela **visão de competência**: a mensalidade de março conta em março, mesmo que paga
em maio. É a visão contabilmente correta, e eu tinha recomendado a de caixa por ser mais fácil de
conferir. Sua escolha vale; o que segue é o que ela implica.

---

## Conflito 1 — A taxa de matrícula sumiria de todos os relatórios ⚠️

**Origem**: Q5 = B cruzada com a Q5 = A do Functional Design da U3.

Na U3 você definiu que a taxa de matrícula é um pagamento **sem mês de referência** (RN-109) —
ela cobre a entrada na escola, não um mês.

Agrupar receita por mês de referência faz a taxa **não pertencer a período nenhum**. Ela
desapareceria de toda a receita por turma e de todo resultado.

E a US-11 exige o contrário, literalmente: *"a taxa é contabilizada como receita"*.

### Clarification Question 1 — Onde a taxa entra no relatório

A) **Pela data de recebimento**, como exceção explícita à regra de competência — a taxa não
cobre mês, então entra no mês em que o dinheiro entrou

B) **No mês de início da matrícula** — a taxa passa a ter um mês atribuído, derivado do
`startedAt`

C) **Fora da receita do período**, exibida em linha própria — "taxas de matrícula no período:
R$ X"

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.**
>
> É a exceção mais simples de explicar: *"mensalidade conta pelo mês que cobre; taxa conta
> quando entra, porque não cobre mês nenhum"*. Uma frase, e o dono entende.
>
> A opção B inventa um mês que a taxa não tem, e criaria um caso estranho: aluno que se matricula
> em março e paga a taxa em maio veria a receita de março mudar em maio.
>
> A opção C é honesta, mas parte o relatório em dois números que o dono vai querer somar de
> cabeça — e somar de cabeça é onde o erro entra.

---

## Conflito 2 — Duas definições de "receita do mês" na mesma aplicação ⚠️

**Origem**: Q5 = B cruzada com o que **já está construído** na U3.

A tela de despesas da U3 (`/expenses`) mostra o resultado do mês somando pagamentos por
`paidAt` — visão de caixa. Ela existe, está testada e funciona.

Com a Q5 = B, os relatórios da U4 usariam mês de referência. O dono veria **dois valores
diferentes para "receita de março"** em duas telas do mesmo sistema, sem nada explicando a
diferença.

É o tipo de discrepância que destrói a confiança no sistema inteiro — o mesmo risco que motivou
não usar cache em dado financeiro (D-09).

### Clarification Question 2 — Como unificar

A) **Mudar a tela da U3** para competência também — uma definição só no sistema inteiro

B) **Manter as duas**, cada uma rotulada com clareza: "entrou no caixa em março" e "referente a
março"

C) **Mudar a U4 para caixa** — ou seja, reverter a Q5 para A

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.**
>
> Se a competência é a visão certa para o negócio, ela deve ser a visão do sistema — não a de uma
> tela. Manter duas obriga o dono a lembrar qual está olhando, toda vez.
>
> Custo: alterar `periodSummaryAction` e a página de despesas, mais os testes. É trabalho da U4,
> não retrabalho perdido — a U3 continua correta, só passa a responder outra pergunta.
>
> A opção B parece prudente e é a mais arriscada: dois números certos, lado a lado, sem que
> ninguém lembre qual é qual.

---

## Conflito 3 — Receita apareceria antes da data de corte

**Origem**: Q5 = B cruzada com o INV-07 e a RN-135.

A U3 permite lançar pagamento referente a um mês **anterior à data de corte** — uma pendência de
março acertada em maio (Q10 = B da U3).

Por competência, essa receita apareceria **em março** — um mês em que o sistema não estava em
uso e sobre o qual ele não se responsabiliza.

O critério de aceite da US-17 diz: *"o relatório considera apenas os lançamentos feitos no
sistema, e não há tentativa de reconstruir períodos anteriores"*.

### Clarification Question 3 — Pagamento retroativo no relatório

A) **Fica fora dos relatórios por período** — o lançamento existe e aparece no histórico do
aluno, mas não entra em receita de mês anterior ao corte

B) **Entra no mês da data de corte**, agrupado como "acertos de períodos anteriores"

C) **Entra normalmente** no mês de referência, mesmo sendo anterior ao corte

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.**
>
> O dinheiro entrou de verdade e precisa aparecer em algum lugar — a opção A o faria sumir do
> resultado, e o dono somaria os pagamentos à mão para entender a diferença.
>
> Agrupá-lo no mês do corte, com rótulo próprio, preserva o INV-07 sem esconder receita: o
> sistema não afirma nada sobre março, e o valor não desaparece.
>
> A opção C reconstruiria um período que ficou nas planilhas, que é exatamente o que o INV-07
> proíbe.

---

## Nota sobre a Q1

Sua resposta foi **C** — o dono escreve o texto da cobrança.

Isso significa que a U4 ganha uma **tela de configuração** que não estava no escopo original da
unidade: onde o texto é escrito, com os marcadores disponíveis (nome, valor, vencimento) e uma
pré-visualização.

Não é pergunta, é registro: entra como item do desenho e do plano de código.

⚠️ E continua valendo o que escrevi no plano — **o texto padrão precisa passar pelo cliente**
antes da entrega, mesmo sendo editável. A primeira mensagem que sair do sistema vai sair com ele.
