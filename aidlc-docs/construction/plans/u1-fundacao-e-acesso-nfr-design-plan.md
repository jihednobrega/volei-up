# Plano de NFR Design — U1 Fundação e Acesso

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Estágio**: CONSTRUCTION — NFR Design
**Criado em**: 2026-07-31T19:04:51Z

> **Escopo de sistema.** Roda uma única vez, na U1. Os padrões definidos aqui valem para as
> quatro unidades.

---

## Como responder

**6 perguntas**. Preencha a letra após cada `[Answer]:` e avise no chat.

A **Question 1** fecha o SECURITY-11, última pendência de segurança sob responsabilidade deste
estágio. A **Question 2** trata de um problema real e específico da combinação serverless com
banco relacional — se ignorado, aparece em produção como falha intermitente e difícil de
diagnosticar.

---

# Parte A — Padrões não funcionais

## Question 1 — Rate limiting ⚠️

> **Regra bloqueante.** O SECURITY-11 exige rate limiting em endpoints públicos.

**Observação relevante antes de decidir**: este sistema tem **exatamente um endpoint público** —
a autenticação. Todo o resto exige sessão válida. E a autenticação **já possui** proteção
projetada: o atraso progressivo da RN-12, apoiado na entidade `TentativaAcesso`.

A) **O atraso progressivo existente já satisfaz a regra** — nenhuma camada adicional. Formalizar o mecanismo já projetado como o controle de rate limiting do sistema

B) **Acrescentar rate limiting por origem** — limite de requisições por endereço de origem no endpoint de autenticação, além do atraso por conta, usando contador no próprio banco

C) **Serviço dedicado de rate limiting** — armazenamento externo em memória, aplicado em todas as rotas

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** O atraso progressivo protege **a conta**, mas não protege **o serviço**:
> um atacante que tente mil e-mails diferentes, uma vez cada, nunca dispara o atraso — porque a
> contagem é por e-mail. Um limite por origem cobre essa lacuna, e o contador cabe na mesma
> tabela que já existe.
>
> A opção A é defensável e cumpre a letra da regra, mas deixa essa brecha aberta. A opção C
> acrescenta um serviço externo, com custo e ponto de falha, para um sistema com um único
> endpoint público e vinte usuários.

---

## Question 2 — Conexões com o banco ⚠️

Funções serverless escalam horizontalmente; cada instância abre suas próprias conexões. Um
Postgres tem limite de conexões simultâneas. Sem tratamento, isso produz **esgotamento de
conexões** — que se manifesta em produção como erro intermitente sob carga, difícil de
reproduzir e de diagnosticar.

A) **Pool gerenciado do provedor** — usar o endpoint com pool que o Neon oferece, sem infraestrutura adicional

B) **Pool na aplicação** — configurar limites no cliente do ORM, com conexões de vida curta

C) **Ambos** — endpoint com pool do provedor e limites conservadores no cliente

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> **Recomendação: C.** As duas camadas resolvem problemas diferentes: o pool do provedor evita
> o esgotamento no servidor, e o limite no cliente evita que uma única instância abra conexões
> em excesso. Custo de configuração próximo de zero, e é o erro mais comum de aplicações Next
> com Postgres em produção.

---

## Question 3 — Cache e revalidação

Quais dados podem ser servidos de cache, e por quanto tempo?

A) **Sem cache** — toda tela consulta o banco. Simples e sempre correto

B) **Cache curto em dados estáveis** — turmas e unidades, que mudam raramente, com revalidação a cada alteração

C) **Cache agressivo com revalidação por evento** — inclusive listas de alunos e matrículas

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** Turmas e unidades mudam raras vezes por mês e são consultadas em quase
> toda tela — é o melhor retorno com o menor risco. Já dados financeiros e de matrícula não
> devem ser servidos de cache: o dono lança um pagamento e precisa vê-lo refletido
> imediatamente. Ver dado financeiro desatualizado destrói a confiança no sistema, que é
> justamente o problema que ele veio resolver.

---

## Question 4 — Resiliência a falhas transitórias

Como tratar falhas momentâneas de rede ou de banco?

A) **Sem repetição** — a falha sobe para o tratador global e o usuário é orientado a tentar novamente

B) **Repetição automática em leituras** — leituras são repetidas até duas vezes com espera crescente; escritas nunca são repetidas automaticamente

C) **Repetição em leituras e escritas idempotentes**

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** Repetir leitura é seguro. Repetir escrita não é: um lançamento de
> pagamento repetido automaticamente pode gerar **duplicidade financeira** — exatamente o tipo
> de erro que destrói a confiança do cliente no sistema. A opção C só seria segura com chave de
> idempotência por operação, o que acrescenta complexidade sem necessidade nesta escala.

---

## Question 5 — Índices e consultas

A consulta central do sistema — alunos de uma turma em um dia da semana — é executada várias
vezes ao dia, na quadra, com rede móvel.

A) **Índices definidos junto ao esquema, com plano de execução verificado nas consultas críticas**

B) **Índices apenas nas chaves estrangeiras**, otimizando depois se houver lentidão

C) **Índices definidos e verificados com massa de dados no alvo de escala** (1.500 alunos)

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> **Recomendação: C.** Verificar índice com banco vazio não prova nada — qualquer consulta é
> rápida sobre dez registros. Como o NFR-07 estabelece meta de menos de um segundo para a lista
> da aula, a verificação precisa acontecer sobre volume representativo. A opção B adia o
> problema para depois de a U2 estar em produção, quando corrigir é mais caro.

---

## Question 6 — Observabilidade

O que o sistema precisa registrar para ser diagnosticável em produção?

A) **Mínimo** — apenas eventos de segurança já exigidos pela auditoria

B) **Eventos de segurança mais erros de aplicação**, com identificador de correlação por requisição

C) **O anterior mais métricas de desempenho** das telas críticas

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** O identificador de correlação é o que transforma "o sistema deu erro"
> num diagnóstico possível — sem ele, o relato do cliente não se conecta a nenhum registro. A
> opção C é desejável, mas métrica de desempenho por tela em um sistema de vinte usuários gera
> mais dado do que capacidade de análise.
>
> A escolha do serviço de destino e a retenção de 90 dias pertencem ao Infrastructure Design,
> onde o SECURITY-14 é cobrado.

---

# Parte B — Plano de execução

## B.1 Preparação

- [x] Confirmar as decisões das Questions 1 a 6 — **B, C, B, B, C, B**; Q2 corrigida pelo usuário de X para C
- [x] Recarregar os 52 requisitos não funcionais
- [x] Recarregar os componentes e fluxos do Application Design

## B.2 Padrões de design

- [x] Criar `aidlc-docs/construction/u1-fundacao-e-acesso/nfr-design/nfr-design-patterns.md`
- [x] Documentar os padrões de segurança — **PS-01 a PS-04**, incluindo rate limiting em duas dimensões
- [x] Documentar os padrões de desempenho — **PD-01 a PD-04**
- [x] Documentar os padrões de resiliência — **PR-01 a PR-04**
- [x] Documentar os padrões de escala — **PE-01, PE-02**
- [x] Documentar os padrões de observabilidade — **PO-01 a PO-03**
- [x] Mapear cada padrão ao requisito que ele atende — **17 padrões mapeados**

## B.3 Componentes lógicos

- [x] Criar `aidlc-docs/construction/u1-fundacao-e-acesso/nfr-design/logical-components.md`
- [x] Definir os componentes de infraestrutura lógica e sua integração — **LC-01 a LC-07**
- [x] Definir o componente de rate limiting e seu armazenamento — LC-01, sem serviço externo
- [x] Definir a camada de acesso ao banco e a gestão de conexões — LC-02, pool em duas camadas
- [x] Definir o tratador global de erro e o registro com correlação — LC-03, LC-04, LC-07
- [x] Registrar o que **não** será construído, e por quê — **7 componentes deliberadamente ausentes**

## B.4 Verificação

- [x] Verificar SECURITY-11 — ✅ **conforme**, atendido por componente concreto (LC-01)
- [x] Verificar que os padrões cobrem os requisitos de desempenho NFR-06 a NFR-11 — ✅
- [x] Registrar as pendências remanescentes — **apenas SECURITY-14**, no Infrastructure Design
- [x] Registrar conclusão em `audit.md` e atualizar `aidlc-state.md`

---
