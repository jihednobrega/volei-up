# Perguntas de Verificação de Requisitos

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Estágio**: INCEPTION — Requirements Analysis
**Criado em**: 2026-07-31T19:04:51Z

---

## Como responder

Preencha a letra escolhida após a tag `[Answer]:` de cada pergunta, **neste arquivo**.
Se nenhuma opção servir, escolha `X) Outro` e descreva sua resposta após a tag.

Muitas perguntas dependem do cliente. Se você ainda não souber, responda
`X) Outro — preciso confirmar com o cliente` e seguimos com a suposição registrada.

Quando terminar, avise no chat.

---

# Parte 1 — Extensões do AI-DLC

## Question 1

Devem ser aplicadas as regras da extensão de **Segurança** neste projeto?

A) Sim — aplicar todas as regras de SEGURANÇA como restrições bloqueantes (recomendado para aplicações de produção)

B) Não — pular todas as regras de SEGURANÇA (adequado para provas de conceito, protótipos e projetos experimentais)

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Contexto para decidir:** o sistema armazena dados pessoais de menores de idade, CPF de
> responsáveis e o financeiro da escola. O cliente levantou espontaneamente a preocupação com
> LGPD. **Recomendação: A.**

---

## Question 2

Devem ser aplicadas as regras de **Testes Baseados em Propriedades (PBT)** neste projeto?

A) Sim — aplicar todas as regras de PBT como restrições bloqueantes (recomendado para projetos com lógica de negócio, transformação de dados, serialização ou componentes com estado)

B) Parcial — aplicar PBT apenas em funções puras e round-trips de serialização (adequado para projetos com complexidade algorítmica limitada)

C) Não — pular todas as regras de PBT (adequado para CRUD simples, projetos só de interface ou camadas finas de integração)

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Contexto para decidir:** o sistema não é CRUD puro — tem cálculo de mensalidade por
> frequência, somatórias financeiras por turma, derivação de lista por dia da semana e cálculo
> de vencimento. São exatamente os pontos onde erro silencioso custa caro. Por outro lado, PBT
> completo pesa num projeto deste porte. **Recomendação: B.**

---

## Question 3

Deve ser aplicada a **linha de base de Resiliência** neste projeto?

Essa extensão aplica práticas de resiliência derivadas do AWS Well-Architected Framework
(Pilar de Confiabilidade), cobrindo tolerância a falhas, alta disponibilidade,
observabilidade e recuperação de desastres.

A) Sim — aplicar a linha de base de resiliência como orientação de design (recomendado para cargas de trabalho críticas de negócio)

B) Não — pular a linha de base de resiliência (adequado para provas de conceito, protótipos e projetos onde iteração rápida importa mais que confiabilidade)

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Contexto para decidir:** a extensão é orientada a workloads AWS de missão crítica. Este é
> um sistema pequeno, em Vercel + Postgres gerenciado, com dois usuários. O requisito real de
> confiabilidade — backup automático do banco — já está fixado no Technical Environment.
> Aplicar a extensão inteira adicionaria peso de design desproporcional ao projeto.
> **Recomendação: B.**

---

# Parte 2 — Regras de negócio

## Question 4

Uma turma pode funcionar em quantos dias por semana?

A) Sempre 2 dias (ex.: terça e quinta), e o aluno escolhe 1 ou os 2

B) Pode ter 2 ou 3 dias, e o aluno escolhe quantos quiser dentre eles

C) Número livre de dias por turma, aluno escolhe qualquer subconjunto

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> Isso define se a frequência é um valor fixo (1x/2x) ou genérico (N vezes). Afeta diretamente
> a tabela de preços.

---

## Question 5

Como o valor da mensalidade é determinado?

A) Pela frequência apenas — 1x por semana tem um preço, 2x tem outro, igual para todas as turmas

B) Pela turma e pela frequência — cada turma tem seus próprios preços de 1x e 2x

C) Valor livre, definido manualmente em cada matrícula

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

---

## Question 6

Um aluno pode estar matriculado em mais de uma turma ao mesmo tempo?

A) Não — um aluno pertence a exatamente uma turma

B) Sim — pode estar em turmas diferentes (ex.: uma técnica e uma competitiva)

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

---

## Question 7

Existe algum tipo de desconto?

A) Não existe desconto

B) Sim — desconto para irmãos

C) Sim — desconto para pagamento antecipado ou anual

D) Sim — bolsa ou isenção para alguns alunos

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: X - Sim, podem existir descontos em casos específicos ou até bolsas para alguns alunos

> Se houver desconto, ele precisa aparecer no relatório por turma como valor efetivamente
> recebido, não como valor de tabela.

---

## Question 8

Como o pagamento deve ser registrado?

A) Apenas valor e data — simples

B) Valor, data e forma de pagamento (Pix, dinheiro, cartão, transferência)

C) Valor, data, forma de pagamento e a qual mês de referência aquele pagamento corresponde

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> A opção C é a que permite responder "o aluno está em dia?" com precisão. As opções A e B
> tornam o controle de inadimplência aproximado.

---

## Question 9

O aluno pode pagar valor diferente do combinado (parcial ou com acréscimo)?

A) Não — sempre paga o valor exato da mensalidade

B) Sim — pode pagar parcialmente, e o sistema deve mostrar o saldo restante

C) Sim — o valor é livre a cada lançamento, sem controle de saldo

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

---

## Question 10

O que acontece quando um aluno sai ou tranca a matrícula?

A) Basta inativar — ele some das listas, mas o histórico financeiro permanece

B) Inativar e registrar o motivo e a data da saída

C) Excluir completamente do sistema

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> Atenção: a opção C conflita com o controle financeiro — apagar o aluno apagaria os
> pagamentos dele dos relatórios de meses já fechados.

---

## Question 11

Para alunos maiores de 18 anos, os dados de responsável são necessários?

A) Não — para maiores de 18 não se pede responsável

B) Sim — sempre há um responsável financeiro, mesmo para adultos

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

---

# Parte 3 — Operação e relatórios

## Question 12

Quantos professores existem e como eles acessam?

A) Um professor, com login próprio

B) Vários professores, cada um com login próprio, vendo apenas as turmas dele

C) Vários professores, com um login compartilhado, vendo todas as turmas

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> A opção C é mais simples de construir, porém mais fraca em LGPD: não há como saber quem
> acessou o quê.

---

## Question 13

Que categorias de despesa a escola precisa acompanhar?

A) Categorias livres, digitadas pelo dono a cada lançamento

B) Lista fixa definida agora (ex.: aluguel de quadra, material, salários, transporte)

C) Lista fixa, mas o dono pode criar novas categorias quando precisar

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

---

## Question 14

Os relatórios devem cobrir qual período?

A) Mês fechado apenas

B) Mês fechado e período personalizado (data inicial e final)

C) Mês, período personalizado e comparação entre meses

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

---

## Question 15

Além do relatório por turma, o dono precisa ver o histórico de um aluno específico?

A) Sim — histórico de pagamentos por aluno é essencial

B) Não — basta a visão por turma e o resultado geral

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

---

## Question 16

Qual deve ser o comportamento da tela inicial do sistema?

A) Lista de vencimentos de hoje e atalho para lançar pagamento

B) Resumo financeiro do mês (recebido, a receber, despesas) mais vencimentos de hoje

C) Lista de turmas do dia, para o professor, e vencimentos, para o dono — diferente por perfil

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

---

# Parte 4 — Dados do cliente

> Estas não são de múltipla escolha. Preencha com a informação real, ou escreva
> "confirmar com o cliente" se ainda não souber.

## Question 17

Qual o nome oficial e completo da escola, como deve aparecer no sistema?

[Answer]: Vôlei UP

---

## Question 18

Quantos alunos ativos e quantas turmas existem hoje? (número aproximado já ajuda)

[Answer]: Confirmar com o cliente

---

## Question 19

Quais são as turmas, com nível, dias e horários? (liste o que souber)

[Answer]: Confirmar com o cliente

---

## Question 20

Quais os valores atuais de taxa de matrícula e de mensalidade (1x e 2x por semana)?

[Answer]: Confirmar com o cliente

---

## Question 21

Qual deve ser o texto padrão da mensagem de cobrança enviada pelo WhatsApp?

[Answer]: Confirmar com o cliente

---

## Question 22

Há algo importante sobre o negócio da escola que não foi coberto acima?

[Answer]: Acredito que não

---
