# Entidades de Domínio — U4 Cobrança e Relatórios

**Estágio**: CONSTRUCTION — Functional Design (U4)
**Gerado em**: 2026-08-01T21:40:00Z

Numeração de regras continua a da U3, que terminou em RN-138.

---

## 1. Visão geral

**Uma entidade nova.** O restante da unidade é derivação sobre o que já existe.

```text
Branch (U1)
  |
  +-- BillingMessageTemplate (novo)   -- texto da cobrança, editável (Q1=C)

Derivado, sem persistência:
  vencimentos do dia      <- Enrollment.dueDay + fuso da escola
  destinatário            <- Student + dados do responsável
  inadimplência           <- settlementOf (U3) + dueDay + hoje
  receita por turma       <- Payment agrupado por mês de referência
  resultado do período    <- periodResult (U3)
```

### Por que quase nada é entidade

A U4 **não registra fato novo**. Ela lê o que a U3 registrou e responde perguntas.

Um relatório gravado ficaria desatualizado no instante em que um pagamento fosse estornado ou
lançado retroativamente — e um relatório que discorda dos lançamentos é pior que relatório
nenhum. É a mesma razão da D-22.

---

## 2. `BillingMessageTemplate` — o texto da cobrança

Decorre da Q1 = C: o dono escreve o texto, o sistema preenche os dados.

| Campo | Tipo | Observação |
| ----- | ---- | ---------- |
| `id` | identificador | |
| `branchId` | referência a `Branch` | Único por filial |
| `body` | texto | Com marcadores; ver abaixo |
| `updatedAt` | data e hora | |
| `updatedById` | referência a `User` | Quem alterou por último |

### Marcadores disponíveis

| Marcador | Substituído por |
| -------- | --------------- |
| `{aluno}` | Nome do aluno |
| `{valor}` | Valor em vigor no mês, formatado em real |
| `{vencimento}` | Data de vencimento, formatada |
| `{turma}` | Nome da turma |
| `{mes}` | Mês de referência por extenso |

### Texto inicial (RN-146)

> Olá! Passando para lembrar da mensalidade do {aluno}, no valor de {valor}, com vencimento em
> {vencimento}. Qualquer dúvida, estou à disposição.

⚠️ **Este texto precisa passar pelo cliente antes da entrega.** Ele é editável, mas a primeira
mensagem que sair do sistema sairá com ele.

### Por que por filial e não por instalação

Segue o INV-08, e tem razão prática: filiais podem ter nomes diferentes e o dono pode querer
assinar de formas distintas. Uma filial nova nasce com o texto padrão.

---

## 3. Conceitos derivados

### 3.1 Vencimento do dia

```text
matrícula vence hoje  <=>  ativa
                       E   valor em vigor no mês corrente > 0
                       E   dia de vencimento resolvido == hoje (fuso da escola)
```

O dia de vencimento é resolvido pela RN-45, já existente: dia inexistente no mês cai no último
dia. Vencimento 31 em fevereiro vence em 28 ou 29.

**Isento sai por construção** (RN-147): o filtro de valor maior que zero é a primeira condição.

### 3.2 Destinatário da cobrança ⚠️

```text
tem responsável cadastrado?  -> telefone do responsável     (Q2=A)
senão, tem telefone próprio? -> telefone do aluno
senão                        -> sem destinatário (RN-152)
```

⚠️ A ordem **não** consulta a idade. A RN-60 mantém o responsável depois dos 18 anos justamente
porque a relação financeira costuma continuar — quem paga é quem recebe a cobrança.

### 3.3 Inadimplência

```text
matrícula pendente no mês  <=>  ativa naquele mês
                            E   valor em vigor no mês > 0
                            E   settlementOf(pagamentos do mês) != SETTLED
                            E   vencimento do mês JÁ PASSOU (a partir do dia seguinte)
```

Reaproveita `settlementOf` da U3 sem reimplementar. Uma matrícula encerrada em março não gera
pendência em abril porque a primeira condição já a exclui.

### 3.4 Receita por turma — visão de competência (Q5=B)

```text
mensalidade  -> conta no MÊS DE REFERÊNCIA
taxa         -> conta no MÊS DO RECEBIMENTO       (C1=A, exceção explícita)
retroativa   -> conta no MÊS DA DATA DE CORTE     (C3=B, rótulo próprio)
estornada    -> não conta                         (RN-121)
```

Três regras e uma exclusão. A frase que explica ao dono:

> *"Mensalidade conta pelo mês que ela cobre. A taxa conta quando entra, porque não cobre mês
> nenhum. O que veio de antes do sistema aparece junto, separado."*

---

## 4. Alteração em código já entregue ⚠️

Decorre da C2 = A.

`periodSummaryAction` e a página `/expenses`, construídas na U3, somam receita por `paidAt`
— visão de caixa. Passam a usar a mesma atribuição da seção 3.4.

**Não é retrabalho**: a U3 está correta, apenas responde outra pergunta. O que muda é a
definição de "receita do mês", que passa a ser **uma só no sistema inteiro**.

Sem essa mudança, o dono veria dois valores diferentes para março em duas telas, sem nada
explicando a diferença — o tipo de discrepância que destrói a confiança no sistema.

---

## 5. O que **não** é entidade

| Conceito | Por quê |
| -------- | ------- |
| Vencimento do dia | Derivado de `dueDay` e da data |
| Inadimplência | Derivada de pagamentos e vencimento |
| Receita por turma | Derivada de pagamentos |
| Resultado do período | Derivado |
| Mensagem enviada | **Não é registrada** — ver abaixo |

### Por que não registramos o envio

O sistema **não envia**. Ele abre o WhatsApp do dono com a mensagem pronta; quem envia é ele, no
aplicativo dele.

Registrar "aviso enviado" seria registrar uma suposição: o dono pode fechar o WhatsApp sem
enviar, e o sistema não tem como saber. Um registro que mente é pior que ausência de registro.

O que fica registrado é o **acesso ao aviso**, na auditoria, com autor e data.

---

## 6. Rastreabilidade

| Conceito | Histórias | Regras |
| -------- | --------- | ------ |
| Vencimentos do dia | US-16 | RN-139 a RN-147 |
| Destinatário e mensagem | US-16 | RN-148 a RN-155 |
| Relatórios | US-17 | RN-156 a RN-166 |
| Inadimplência | US-18 | RN-167 a RN-172 |
