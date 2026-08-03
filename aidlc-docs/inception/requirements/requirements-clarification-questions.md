# Perguntas de Esclarecimento — Requirements Analysis

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Estágio**: INCEPTION — Requirements Analysis (esclarecimento)
**Criado em**: 2026-07-31T19:04:51Z

---

Detectei **2 contradições** e **3 ambiguidades** nas suas respostas. Elas precisam ser
resolvidas antes de eu gerar o documento de requisitos, porque afetam diretamente a
modelagem de dados — errar aqui é caro de corrigir depois.

Responda preenchendo a letra após cada tag `[Answer]:`, como antes.

---

## Contradição 1: Descontos existem, mas o valor pago é sempre exato

Você indicou na **Q7** que *"podem existir descontos em casos específicos ou até bolsas para
alguns alunos"*, mas na **Q9** indicou **A) Não — sempre paga o valor exato da mensalidade**.

São afirmações incompatíveis: se há desconto ou bolsa, o valor pago difere do valor de tabela
da turma. A pergunta é *onde* o desconto vive.

### Clarification Question 1

Como o desconto deve funcionar?

A) O desconto define o valor da matrícula daquele aluno. Ao matricular, o dono ajusta o valor mensal dele (ex.: tabela R$ 200, mas este aluno fica em R$ 150). A partir daí, o aluno sempre paga exatamente esse valor combinado

B) O valor da turma é fixo, e o desconto é aplicado a cada pagamento, informando o motivo

C) Existe um cadastro de descontos (irmão, bolsa, antecipado) que o dono aplica à matrícula, e o sistema calcula o valor final automaticamente

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** É a mais simples e cobre bolsa integral (valor R$ 0), desconto de irmão
> e qualquer caso excepcional, sem exigir um cadastro de regras de desconto. Mantém a Q9
> verdadeira: o aluno sempre paga o valor exato **combinado com ele**.

---

## Contradição 2: Dias livres por turma, mas preço só de "1x e 2x"

Na **Q4** você escolheu **C) Número livre de dias por turma, aluno escolhe qualquer
subconjunto**. Na **Q5** escolheu **B) Cada turma tem seus próprios preços de 1x e 2x**.

Se uma turma pode ter 4 dias e o aluno escolher 3, não existe preço definido para essa
situação — a tabela "1x e 2x" não cobre o caso.

### Clarification Question 2

Como o preço deve ser calculado quando a turma tem mais de 2 dias?

A) Cada turma tem uma tabela de preços por quantidade de dias (1 dia = R$ X, 2 dias = R$ Y, 3 dias = R$ Z), preenchida conforme os dias que a turma oferece

B) Cada turma tem um valor por dia, e o sistema multiplica pela quantidade de dias escolhidos

C) Na prática, todas as turmas têm no máximo 2 dias — a opção C da Q4 foi escolhida só por segurança, e a tabela 1x/2x resolve

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Cobre qualquer configuração sem impor proporcionalidade — escolas
> costumam cobrar menos que o dobro por 2x, o que a opção B não permite. Se a resposta for C,
> o sistema fica mais simples: vale confirmar com o cliente antes.

---

## Ambiguidade 1: Aluno em mais de uma turma

Na **Q6** você indicou que o aluno pode estar em mais de uma turma. Combinado com a **Q5**
(preço por turma) e a **Q8** (pagamento com mês de referência), isso levanta uma dúvida sobre
como a cobrança funciona.

### Clarification Question 3

Se um aluno está em duas turmas, como funciona a mensalidade?

A) Uma cobrança por turma — cada matrícula tem seu valor e seu vencimento, tratadas de forma independente

B) Uma cobrança só, somando o valor das duas matrículas, com um único vencimento para o aluno

C) Uma cobrança só, com valor combinado à parte pelo dono (pacote com desconto), independente da soma

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: B.** Mantém o vencimento fixo por aluno, como já foi decidido, e evita que o
> dono tenha que cobrar a mesma pessoa duas vezes no mês. A opção A é mais precisa
> contabilmente, mas cria confusão na operação diária.

---

## Ambiguidade 2: Bolsa integral

A **Q7** menciona bolsas. Se um aluno tem bolsa integral, ele não paga nada — mas o sistema
precisa saber o que fazer com ele.

### Clarification Question 4

Como o sistema deve tratar um aluno com bolsa integral (isento de mensalidade)?

A) Mensalidade com valor R$ 0. Ele não aparece na lista de vencimentos e conta como isento nos relatórios

B) Ele fica marcado como isento e simplesmente não entra no controle financeiro

C) Não existem bolsas integrais — apenas descontos parciais

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Deixa visível quantos isentos a escola carrega, que é uma informação de
> gestão relevante. A opção B esconde esse custo.

---

## Ambiguidade 3: Professor por turma ou por dia

Na **Q12** você indicou que cada professor vê **apenas as turmas dele**. Combinado com a
**Q4** (turma com número livre de dias), surge a dúvida de como o professor é vinculado.

### Clarification Question 5

Como o professor é associado às turmas?

A) Cada turma tem um professor responsável, que vê todos os dias daquela turma

B) Cada dia da turma pode ter um professor diferente (ex.: turma intermediária com professor A na terça e professor B na quinta)

C) Uma turma pode ter vários professores, e todos veem todos os dias dela

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A**, por simplicidade — a menos que a escola já opere com rodízio de
> professores, caso em que B é necessário e melhor decidir agora do que remodelar depois.

---

## Observação adicional (não é pergunta)

As respostas Q4=C, Q6=B, Q7 (descontos) e Q14=C ampliaram o escopo em relação ao que foi
estimado na proposta comercial, que assumia frequência fixa 1x/2x, um aluno em uma turma e
relatório mensal simples. Isso está detalhado na mensagem do chat.

---
