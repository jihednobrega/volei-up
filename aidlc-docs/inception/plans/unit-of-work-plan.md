# Plano de Unidades de Trabalho

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Estágio**: INCEPTION — Units Generation, Parte 1 (Planejamento)
**Criado em**: 2026-07-31T19:04:51Z
**Base**: `requirements.md`, `stories.md` (20 histórias), `application-design.md` (12 componentes),
`execution-plan.md` (previsão de 4 unidades)

---

## Como responder

**6 perguntas** sobre decomposição. Preencha a letra após cada `[Answer]:` **neste arquivo** e
avise no chat.

Estas decisões definem **em que ordem o sistema é construído** e o que o cliente vê a cada
marco. Elas têm consequência contratual direta.

---

# Parte A — Decisões de decomposição

## Question 1 — Estratégia de agrupamento

Como agrupar as 20 histórias em unidades de trabalho?

A) **Por capacidade de negócio** — cada unidade entrega uma capacidade completa e utilizável (acesso, cadastros, financeiro, relatórios), alinhada aos marcos da proposta comercial

B) **Por camada técnica** — uma unidade para banco e modelos, outra para lógica, outra para telas

C) **Por persona** — primeiro tudo o que o professor usa, depois tudo o que o dono usa

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** É a única das três em que o fim de uma unidade produz algo que o cliente
> consegue usar e aprovar. A opção B entregaria "o banco pronto" no marco 1 — nada demonstrável,
> e pagamento por marco fica difícil de justificar. A opção C fatia mal: o professor depende de
> matrícula e turma, que são do dono.

---

## Question 2 — Modelo de implantação e organização do código

Como o sistema é estruturado e publicado?

A) **Aplicação única, com módulos lógicos** — um projeto Next.js, implantado de uma vez. As unidades são fases de construção, não artefatos separados

B) **Monorepo com pacotes** — pacotes separados por domínio, publicados juntos

C) **Serviços independentes** — cada unidade é implantável separadamente

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Duas pessoas usam o sistema, a escala é de ~400 alunos e há um único
> desenvolvedor. As opções B e C introduzem custo de coordenação, versionamento e implantação
> sem nenhum benefício correspondente nesta escala — é a definição de excesso de engenharia.
> O Technical Environment já define uma estrutura de aplicação única.

---

## Question 3 — Quantidade e fronteiras das unidades

Como cortar as unidades?

A) **4 unidades**, conforme previsto no plano de execução:
   U1 Fundação e acesso · U2 Cadastros e aula do dia · U3 Financeiro · U4 Cobrança e relatórios

B) **3 unidades** — juntar cobrança e relatórios ao financeiro:
   U1 Fundação e acesso · U2 Cadastros e aula do dia · U3 Financeiro completo

C) **5 unidades** — separar receitas de despesas:
   U1 Fundação · U2 Cadastros e aula do dia · U3 Receitas · U4 Despesas · U5 Cobrança e relatórios

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Coincide com os quatro marcos da proposta comercial, o que faz o
> cronograma de pagamento e o cronograma técnico serem o mesmo cronograma — não dois que
> precisam ser reconciliados. A opção B concentraria demais no fim: a última unidade ficaria
> com quase metade do trabalho. A opção C fragmenta demais — despesas é uma tela simples, não
> sustenta uma unidade própria.

---

## Question 4 — Sequência e paralelismo

Como as unidades se sucedem?

A) **Estritamente sequencial** — U1, depois U2, depois U3, depois U4. Uma unidade só começa quando a anterior está concluída e aprovada

B) **Sequencial com sobreposição** — a unidade seguinte pode começar quando a anterior estiver em homologação

C) **Paralelo onde possível** — unidades sem dependência direta são construídas simultaneamente

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** As dependências são reais e não contornáveis: sem acesso e papéis (U1)
> nada é alcançável; sem matrícula (U2) não há o que cobrar; sem lançamentos (U3) não há o que
> relatar. Além disso, o desenvolvimento é de uma pessoa só — paralelismo sem equipe é
> alternância de contexto, que custa mais do que rende.

---

## Question 5 — Entrada em produção

Quando cada unidade chega ao ambiente de produção?

A) **Cada unidade vai a produção assim que concluída e aprovada**

B) **Homologação a cada unidade; produção a partir da U2**, quando existe uso real — o professor passa a usar a lista da aula do dia

C) **Tudo em produção somente ao final da U4**

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** A U1 sozinha não tem uso — é uma tela de entrada sem nada atrás. Já a U2
> resolve integralmente a dor do professor, e colocá-la em produção na semana 4 significa
> metade do valor do projeto entregue na metade do prazo. A opção C desperdiça essa
> oportunidade e concentra todo o risco de adoção no final.
>
> **Consequência**: a partir da U2 haverá dados reais em produção. As unidades seguintes
> passam a exigir cuidado com migração de esquema, e a **data de corte (INV-07) é o momento em
> que a U3 entra em produção** — antes disso não há lançamento financeiro no sistema.

---

## Question 6 — Histórias transversais

As histórias US-19 (tela inicial por perfil) e US-20 (auditoria) atravessam todas as unidades.
Onde alocá-las?

A) **US-19 evolui a cada unidade** — versão mínima na U1, enriquecida conforme funcionalidades surgem. **US-20 inteira na U1**, como fundação

B) **US-19 inteira na U4**, quando tudo que ela exibe já existe. **US-20 na U1**

C) **Ambas na U1**, completas desde o início

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** A tela inicial é o ponto de entrada — precisa existir desde a U1, ainda
> que mostrando pouco. Deixá-la para a U4 obrigaria a construir navegação provisória que seria
> descartada. Já a auditoria precisa nascer completa na U1: se lançamentos da U3 forem gravados
> sem autor e data, esse dado está perdido para sempre, e o SECURITY-13 seria violado
> retroativamente.

---

# Parte B — Plano de execução

> Executado na Parte 2, após aprovação deste plano.

## B.1 Preparação

- [x] Confirmar as decisões das Questions 1 a 6 — **A, A, A, A, B, A**; sem ambiguidade
- [x] Recarregar as 20 histórias com sua marcação de criticidade
- [x] Recarregar os 12 componentes e o grafo de dependências
- [x] Recarregar a sequência de dependências entre histórias registrada na validação INVEST

## B.2 Definição das unidades

- [x] Criar `aidlc-docs/inception/application-design/unit-of-work.md`
- [x] Definir cada unidade: nome, objetivo, escopo e critério de conclusão — **4 unidades**
- [x] Associar a cada unidade os componentes que ela constrói — **12 componentes distribuídos**
- [x] Registrar o valor entregue ao cliente ao fim de cada unidade
- [x] **Greenfield**: documentar a estratégia de organização de código — aplicação única; unidades são fases de construção
- [x] Registrar o alinhamento entre unidades e marcos comerciais — **cronograma técnico = cronograma de pagamento**

## B.3 Dependências entre unidades

- [x] Criar `aidlc-docs/inception/application-design/unit-of-work-dependency.md`
- [x] Montar a matriz de dependências entre unidades — **triangular inferior**
- [x] Documentar, para cada dependência, qual componente ou dado a origina — **12 dependências**
- [x] Verificar ausência de dependência circular entre unidades — **sem ciclo**
- [x] Registrar a sequência obrigatória de construção — U1 → U2 → U3 → U4
- [x] Registrar os pontos de coordenação: migração de esquema, reverificação da allow list, data de corte

## B.4 Mapa de histórias

- [x] Criar `aidlc-docs/inception/application-design/unit-of-work-story-map.md`
- [x] Alocar as 20 histórias às unidades
- [x] Verificar que **toda** história está alocada, sem órfã e sem duplicidade — **20 de 20**
- [x] Registrar a distribuição de histórias críticas por unidade — U1: 2 · U2: 6 · U3: 1 · U4: 3
- [x] Mapear os requisitos funcionais cobertos por cada unidade — **RF-01 a RF-51 cobertos**

## B.5 Validação

- [x] Verificar que cada unidade entrega valor verificável isoladamente — ⚠️ **U1 não entrega valor isolado**; intencional, e a razão da decisão Q5=B de mantê-la em homologação
- [x] Verificar que os invariantes têm unidade responsável — **7 de 7**
- [x] Verificar que a sequência respeita as dependências de componentes — matriz triangular, sem ciclo
- [x] Verificar que nenhuma unidade concentra risco desproporcional — ⚠️ **U2 concentra 6 das 12 histórias críticas**; aceito e justificado: fatiá-la produziria unidade sem valor demonstrável
- [x] Registrar conclusão em `audit.md` e atualizar `aidlc-state.md`

---

## Artefatos obrigatórios deste estágio

| Artefato | Caminho |
| -------- | ------- |
| Definição das unidades | `aidlc-docs/inception/application-design/unit-of-work.md` |
| Dependências | `aidlc-docs/inception/application-design/unit-of-work-dependency.md` |
| Mapa de histórias | `aidlc-docs/inception/application-design/unit-of-work-story-map.md` |

---
