# Perguntas de Esclarecimento — NFR Requirements (U1)

**Estágio**: CONSTRUCTION — NFR Requirements (esclarecimento)
**Criado em**: 2026-07-31T19:04:51Z

---

## Contradição 1: Múltiplas unidades

Você respondeu **C** na Question 1 — *"Preparado para múltiplas unidades: arquitetura pronta
para a escola abrir filiais"*.

Isso conflita com três decisões já registradas e aprovadas:

| Documento | Registro |
| --------- | -------- |
| `docs/vision.md`, seção 7 | "Múltiplas unidades e permissões por papel — Não há evidência de necessidade. Um único perfil administrador basta." Fase alvo: *"Quando houver 2ª unidade"* |
| `aidlc-docs/inception/requirements/requirements.md`, seção 8 | "Múltiplas unidades" listado como fora de escopo, sem fase alvo |
| `docs/proposta-comercial.md`, seção 3 | "Controle de mais de uma unidade — Não se aplica hoje" |

Além disso, o cliente **não mencionou filiais** em nenhum momento do levantamento.

### Por que isso importa

Existem duas coisas muito diferentes por trás da palavra "preparado", com custos que diferem
em uma ordem de grandeza:

**Preparar o caminho** significa deixar o modelo de dados compatível com um futuro
multi-unidade — por exemplo, toda entidade principal já nascer com referência a uma unidade,
preenchida com uma unidade única padrão. Nenhuma tela nova, nenhuma permissão nova, nenhuma
funcionalidade visível. Custo: praticamente zero agora, e evita uma migração dolorosa depois.

**Implementar o recurso** significa cadastro de unidades, vínculo de usuários a unidades,
permissões por unidade, seleção de unidade na interface, relatórios segmentados e a regra de
quem enxerga o quê. Custo: estimo de 6 a 10 dias adicionais, sobre um escopo que já havia
crescido de 8 a 12 dias além do orçado.

### Clarification Question 1

O que você quis dizer com a opção C?

A) **Preparar o caminho, sem implementar o recurso** — o modelo de dados nasce compatível com múltiplas unidades, mas o sistema opera com uma única unidade implícita. Nenhuma tela, permissão ou relatório por unidade no MVP

B) **Implementar multi-unidade de verdade agora** — com cadastro de unidades, permissões e relatórios segmentados. Escopo e prazo aumentam, e a proposta comercial precisa ser renegociada antes do Code Generation

C) **Foi engano** — vale a recomendação original (opção B da Question 1): dimensionar para ~1.500 alunos, sem multi-unidade

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: A.** É o meio-termo honesto. Custa quase nada hoje, respeita o escopo
> contratado, e se a escola realmente abrir uma segunda unidade daqui a dois anos, a migração
> é acrescentar telas — não remodelar o banco inteiro com dados reais em produção.
>
> A opção B é legítima **se o cliente pediu**. Mas nesse caso a conversa precisa ser comercial
> antes de técnica: escopo fechado com feature nova exige troca ou aditivo, e essa decisão tem
> que acontecer agora, não na entrega.
>
> Se a resposta for B, uma pergunta se torna necessária: **o cliente mencionou abrir filial?**
> Construir para uma hipótese que nem o cliente levantou é o tipo de decisão que consome
> orçamento sem gerar valor.

---

## Observação sobre a Question 4 — não é pergunta

Você escolheu **A** (perda de até 24 horas), divergindo da minha recomendação de recuperação
para um ponto no tempo. Registrado e acatado — apenas deixo a consequência escrita, para que
ela esteja documentada caso algum dia se materialize:

> Numa falha grave do banco, a escola perde os lançamentos do dia corrente. Na prática, o dono
> precisará relembrar quais pagamentos recebeu naquele dia, sem o sistema ter como ajudá-lo.

Isso será registrado como **risco aceito** no documento de requisitos não funcionais, com sua
decisão nominalmente atribuída. Não requer ação.

---
