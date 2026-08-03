# Plano de Application Design

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Estágio**: INCEPTION — Application Design
**Criado em**: 2026-07-31T19:04:51Z
**Base**: `requirements.md` (51 RF, 26 RNF, 7 invariantes), `stories.md` (20 histórias),
`docs/tech-env.md` (stack e invariantes técnicos)

---

## Como responder

**7 perguntas** de arquitetura. Preencha a letra após cada `[Answer]:` **neste arquivo** e
avise no chat.

Estas decisões definem a estrutura do código. São reversíveis, mas caras de reverter depois
que houver código escrito — por isso são feitas agora.

Escopo deste estágio: **identificação de componentes, suas responsabilidades e interfaces**.
As regras de negócio detalhadas vêm depois, em Functional Design, por unidade.

---

# Parte A — Decisões de arquitetura

## Question 1 — Organização do código

Como organizar os módulos do sistema?

A) **Por camada** — `lib/db/`, `lib/actions/`, `lib/schemas/`, como está definido no Technical Environment. Cada pasta agrupa um tipo de arquivo, de todos os domínios

B) **Por domínio** — `lib/alunos/`, `lib/turmas/`, `lib/matriculas/`, `lib/financeiro/`. Cada pasta contém tudo daquele domínio: consulta, ação, schema e regra

C) **Híbrido** — camadas no topo, domínios dentro: `lib/db/alunos.ts`, `lib/actions/alunos.ts`, `lib/schemas/aluno.ts`

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> **Recomendação: C.** É exatamente o que o Technical Environment já descreve nos exemplos de
> código canônico, então não cria divergência. Mantém a regra "só `lib/db/` fala com o Prisma"
> visível pela própria estrutura de pastas, o que é difícil de violar por acidente. A opção B
> é superior em projetos grandes, mas aqui espalharia a fronteira de acesso ao banco por
> várias pastas, enfraquecendo o INV-06.

---

## Question 2 — Camada de domínio

Onde ficam os cálculos e as regras de negócio — preço por quantidade de dias, valor efetivo da
matrícula, situação de inadimplência, totais dos relatórios?

A) **Dentro das Server Actions** — a action valida, calcula e grava

B) **Numa camada de domínio pura**, separada — funções sem acesso a banco, que recebem dados e devolvem resultado. As actions orquestram: buscam dados, chamam o domínio, gravam

C) **Dentro das consultas do banco** — cálculos resolvidos em SQL/Prisma sempre que possível

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** Três motivos concretos, não estéticos:
> 1. A extensão PBT está ativa, e testes de propriedade exigem **funções puras**. Regra
>    embutida em action ou em SQL não é testável por propriedade.
> 2. O INV-04 (dinheiro em centavos) só se sustenta se houver um lugar único onde o cálculo
>    acontece.
> 3. O RNF-07 torna obrigatória a cobertura de testes nos cálculos financeiros — muito mais
>    barato sobre função pura do que sobre action com banco.
>
> A opção C tem lugar nos relatórios, por desempenho — ver Question 7.

---

## Question 3 — Aplicação da allow list do professor (INV-06)

Como garantir estruturalmente que o professor nunca receba campo além de nome e turma?

A) **Verificação dentro de cada consulta** — cada função de consulta checa o papel do usuário e ajusta a projeção

B) **Módulo de leitura separado para o professor** — `lib/db/professor/` contém as únicas consultas que o professor pode acionar, todas com projeção fixa e mínima. Nenhuma consulta do dono é acessível a ele

C) **Uma camada de mapeamento na saída** — as consultas retornam tudo e um mapeador remove os campos proibidos antes de responder

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** É a única das três em que **esquecer** não gera vazamento. Na A, uma
> consulta nova escrita sem a verificação vaza. Na C, um caminho que pule o mapeador vaza. Na
> B, o professor só alcança um conjunto fechado de funções que já nascem com projeção mínima
> — um campo novo no cadastro de aluno é invisível para ele por construção, sem ninguém
> precisar lembrar de nada.
>
> Foi essa a diferença entre "esconder o sensível" e *allow list* discutida no
> Technical Environment.

---

## Question 4 — Representação dos dias da matrícula (INV-01)

Como representar quais dias da semana o aluno treina?

A) **Tabela própria** — cada linha é um par matrícula + dia da semana

B) **Coluna de lista** — um campo array na matrícula contendo os dias

C) **Campos booleanos** — uma coluna por dia da semana (segunda, terça, quarta...)

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** A consulta central do sistema — "quem treina nesta turma nesta
> quinta-feira" (US-13) — é uma junção direta e indexável na opção A. Nas opções B e C ela
> vira varredura com filtro em memória ou uma condição por coluna. Como essa consulta roda
> várias vezes por dia, na quadra, com rede móvel, a diferença é sentida.
>
> A opção A também representa naturalmente a restrição de que o dia escolhido precisa existir
> na turma.

---

## Question 5 — Contrato de retorno das Server Actions

Como as ações devolvem sucesso e falha?

A) **Tipo de resultado discriminado** — `{ ok: true }` ou `{ ok: false, erro }`, como no exemplo canônico do Technical Environment. Erro esperado é valor de retorno, não exceção

B) **Exceções** — a action lança erro e um tratador global converte em resposta

C) **Híbrido** — erro de validação como retorno, falha inesperada como exceção capturada pelo tratador global

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> **Recomendação: C.** É o que o SECURITY-15 pede na prática: erro previsível tratado
> explicitamente, falha inesperada capturada por um tratador global que devolve mensagem
> genérica ao usuário (RNF-17) e registra o detalhe internamente. A opção A pura acabaria
> transformando falha de banco em `{ ok: false }` silencioso, escondendo problema real.

---

## Question 6 — Serviço de mensagem de cobrança

Como estruturar a geração do link `wa.me` (US-16)?

A) **Função pura de domínio** — recebe dados da matrícula e do contato, devolve o texto e a URL montada. Sem efeito colateral

B) **Componente de interface** — o botão monta o link diretamente na tela

C) **Serviço com estado** — registra que o aviso foi enviado, além de gerar o link

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Montagem de texto e URL é transformação pura — testável, inclusive por
> propriedade. A opção C é tentadora, mas registra uma informação que o sistema não consegue
> garantir: abrir o WhatsApp não prova que a mensagem foi enviada. Registrar "avisado" com
> base em um clique produziria dado falso no controle de cobrança.

---

## Question 7 — Estratégia dos relatórios

Como calcular os relatórios de receita por turma, resultado e inadimplência (US-17, US-18)?

A) **Agregação no banco** — somas e agrupamentos resolvidos em consulta, retornando já totalizado

B) **Agregação em memória** — busca os lançamentos do período e soma na camada de domínio

C) **Híbrido** — filtro e agrupamento no banco, cálculo monetário final na camada de domínio

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> **Recomendação: C.** O banco faz o que faz bem (filtrar por período, agrupar por turma) e o
> cálculo de valores permanece na camada de domínio, onde é testável por propriedade e onde o
> INV-04 é garantido em um lugar só. A opção A espalharia aritmética monetária para dentro de
> consultas, fora do alcance dos testes exigidos pelo RNF-07. A opção B é aceitável na escala
> deste sistema (~400 alunos), mas desperdiça o banco à toa.

---

# Parte B — Plano de execução

> Executado após a aprovação, gerando os artefatos de design.

## B.1 Preparação

- [x] Confirmar as decisões das Questions 1 a 7 — **C, B, B, A, C, A, C**; sem ambiguidade e sem contradição
- [x] Recarregar os 7 invariantes de domínio e mapear qual componente é responsável por cada um
- [x] Mapear as 20 histórias para as capacidades funcionais que elas exigem

## B.2 Componentes

- [x] Criar `aidlc-docs/inception/application-design/components.md`
- [x] Identificar os componentes — **12**: 4 de núcleo, 2 de domínio base, 1 central, 5 derivados
- [x] Definir a responsabilidade de cada componente
- [x] Definir a interface de cada componente — o que expõe e o que mantém interno
- [x] Registrar, para cada invariante, o componente que o garante — **7 de 7 mapeados**

## B.3 Métodos

- [x] Criar `aidlc-docs/inception/application-design/component-methods.md`
- [x] Definir assinaturas de método por componente — **75 métodos**
- [x] Registrar o propósito de alto nível de cada método
- [x] **Não** detalhar regra de negócio — respeitado; detalhamento remetido a Functional Design
- [x] Marcar quais métodos são puros — **31 puros, 30 de dados, 14 de orquestração**

## B.4 Serviços

- [x] Criar `aidlc-docs/inception/application-design/services.md`
- [x] Definir a camada de orquestração — **sequência obrigatória de 6 passos por action**
- [x] Definir o serviço de autorização (S-01) e como é acionado — defesa em 3 camadas
- [x] Definir o serviço de auditoria (S-02), atendendo RF-49, RF-50 e RF-51
- [x] Definir o serviço de tratamento de erro (S-03), conforme Q5=C e SECURITY-15
- [x] Documentar os padrões de orquestração dos fluxos críticos — **F-01 a F-04**

## B.5 Dependências

- [x] Criar `aidlc-docs/inception/application-design/component-dependency.md`
- [x] Montar a matriz de dependências entre componentes
- [x] Documentar os padrões de comunicação entre camadas
- [x] Incluir fluxo de dados dos três fluxos críticos: matrícula, lista da aula do dia, lançamento de pagamento
- [x] Verificar ausência de dependência circular — **grafo estritamente direcionado, sem ciclo**
- [x] Incluir grafo em Mermaid com alternativa em texto, conforme `content-validation.md`

## B.6 Consolidação e validação

- [x] Criar `aidlc-docs/inception/application-design/application-design.md` consolidando os quatro documentos
- [x] Verificar que todo componente rastreia a pelo menos uma história — **12 de 12**
- [x] Verificar que os 7 invariantes têm componente responsável identificado — **7 de 7**
- [x] Verificar conformidade com SECURITY-11 — **autorização isolada em `lib/auth.ts` e `lib/db/professor/`**
- [x] Verificar que a fronteira de acesso ao banco não é ultrapassada — **somente `lib/db/**`**
- [x] Registrar conclusão em `audit.md` e atualizar `aidlc-state.md`

---

## Artefatos obrigatórios deste estágio

| Artefato | Caminho |
| -------- | ------- |
| Componentes | `aidlc-docs/inception/application-design/components.md` |
| Métodos | `aidlc-docs/inception/application-design/component-methods.md` |
| Serviços | `aidlc-docs/inception/application-design/services.md` |
| Dependências | `aidlc-docs/inception/application-design/component-dependency.md` |
| Consolidado | `aidlc-docs/inception/application-design/application-design.md` |

---
