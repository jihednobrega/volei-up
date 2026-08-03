# Application Design — Consolidado

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Estágio**: INCEPTION — Application Design
**Gerado em**: 2026-07-31T19:04:51Z

Documento de síntese. O detalhamento está em:

| Documento | Conteúdo |
| --------- | -------- |
| [components.md](components.md) | 12 componentes, responsabilidades e interfaces |
| [component-methods.md](component-methods.md) | 75 assinaturas de método, com classificação de pureza |
| [services.md](services.md) | Camada de orquestração e os 4 fluxos críticos |
| [component-dependency.md](component-dependency.md) | Matriz, grafo e fluxo de dados |

---

## 1. Decisões de arquitetura

| # | Decisão | Escolha | Fundamento |
| - | ------- | ------- | ---------- |
| 1 | Organização do código | Híbrida — camadas no topo, domínios dentro | Mantém a fronteira de acesso ao banco visível pela estrutura de pastas |
| 2 | Regras de negócio | Camada de domínio pura, separada | Exigência prática de PBT, INV-04 e RNF-07 |
| 3 | Allow list do professor | Módulo de leitura separado, com projeção fixa | Única opção em que **esquecer** não gera vazamento |
| 4 | Dias da matrícula | Tabela própria | A consulta central vira junção indexável |
| 5 | Retorno das actions | Híbrido — validação como retorno, falha como exceção | SECURITY-15 e RNF-17 |
| 6 | Mensagem de cobrança | Função pura, sem registro de envio | Registrar clique como "avisado" produziria dado falso |
| 7 | Relatórios | Banco filtra e agrupa, domínio calcula | Mantém aritmética monetária sob teste |

---

## 2. Arquitetura em quatro camadas

```text
APRESENTACAO    renderiza                    sem regra, sem banco
     |
ORQUESTRACAO    autoriza, valida,            Server Actions
     |          coordena, persiste, audita
     +----------------+
     |                |
DOMINIO          DADOS                       dominio: puro, sem I/O
funcoes puras    unica fronteira Prisma      dados: sem regra de negocio
```

**A regra que sustenta o desenho**: o domínio não conhece o banco, e o banco não conhece regra
de negócio. Só a orquestração enxerga os dois lados.

---

## 3. Os doze componentes

**Núcleo** — transversais, não dependem de nenhum domínio
C-01 Dinheiro (INV-04) · C-02 Calendário (INV-05) · C-03 Acesso (INV-06) · C-04 Auditoria

**Domínio base**
C-05 Alunos · C-06 Turmas

**Domínio central**
C-07 Matrículas (INV-01, INV-02, INV-03)

**Domínio derivado**
C-08 Aula do Dia · C-09 Receitas · C-10 Despesas · C-11 Cobrança · C-12 Relatórios (INV-07)

---

## 4. Três decisões que merecem destaque

### 4.1 O domínio é folha do grafo

Nenhuma função de domínio chama outro componente, acessa banco ou lê o relógio. Ela recebe
dados e devolve resultado. São **31 métodos puros** concentrando toda a regra de negócio e todo
o cálculo monetário do sistema.

Isso não é preferência estética. A extensão PBT está ativa e testes de propriedade exigem
função pura; o RNF-07 torna obrigatória a cobertura sobre cálculo financeiro. Regra embutida em
Server Action ou em SQL simplesmente não é alcançável por esses testes.

### 4.2 O professor não tem o que filtrar

A restrição do INV-06 não é implementada removendo campos depois de buscá-los. O professor
alcança um conjunto fechado de duas consultas, em `lib/db/professor/`, cujas projeções são
fixas e mínimas — `{ id, nome }` para aluno.

A consequência prática: um campo novo adicionado ao cadastro de aluno no futuro nasce invisível
para o professor, sem ninguém precisar lembrar de escondê-lo. **O dado protegido nunca sai do
banco.**

A consulta `alunosDaAula` recebe o identificador do professor como primeiro parâmetro e filtra
por ele — a autorização é parte da consulta, não uma verificação anterior que se possa
esquecer.

### 4.3 Matrículas é o ponto de concentração de risco

Cinco componentes dependem de C-07, consequência direta de a matrícula carregar dias, valor e
vencimento. Um erro de modelagem ali se propaga para a lista de chamada, a cobrança, a
inadimplência e os relatórios.

Daí decorrem duas consequências práticas: a sequência obrigatória U1 → U2 → U3 → U4 no plano de
execução, e a concentração de esforço de design e teste nesse componente.

---

## 4.4 Revisão de 31/07/2026 — múltiplas unidades

Acrescentado o componente **C-13 Unidades**, garantindo o **INV-08**: todo dado operacional
pertence a exatamente uma unidade.

A técnica de aplicação é a mesma da allow list do professor — **impossibilitar o erro em vez de
proibi-lo**. O escopo de unidade é um tipo produzido exclusivamente pelas guardas de acesso,
sem construtor público. Uma consulta operacional sem escopo de unidade não é expressável no
código, da mesma forma que uma consulta do professor não alcança campo fora da projeção.

Há um requisito que protege a adoção e merece destaque: com **uma única unidade**, o conceito
desaparece completamente da interface (RF-58). A escola tem uma unidade hoje; se o recurso
introduzisse uma etapa de seleção na operação diária, pioraria o produto real em nome de um
cenário hipotético.

---

## 5. Responsabilidade pelos invariantes

| Invariante | Componente | Garantia estrutural |
| ---------- | ---------- | ------------------- |
| INV-01 | C-07, C-08 | Tabela própria de dias; lista deriva de junção turma × dia |
| INV-02 | C-07 | Valor é coluna da matrícula |
| INV-03 | C-07 | Vencimento é coluna da matrícula |
| INV-04 | C-01 | Tipo dedicado; ausência deliberada de conversão para decimal |
| INV-05 | C-02 | Único componente que resolve dia da semana; não lê o relógio |
| INV-06 | C-03, C-08 | Conjunto fechado de consultas com projeção mínima |
| INV-07 | C-12 | Apuração apenas sobre lançamentos do sistema |

---

## 6. Validação do estágio

| Verificação | Resultado |
| ----------- | --------- |
| Todo componente rastreia a pelo menos uma história | ✅ 12 de 12 |
| Todas as histórias têm componente responsável | ✅ 20 de 20 |
| Todo invariante tem componente responsável | ✅ 7 de 7 |
| Ausência de dependência circular | ✅ Grafo estritamente direcionado |
| Fronteira do Prisma respeitada | ✅ Somente `lib/db/**` |
| Domínio sem I/O e sem relógio | ✅ 31 métodos puros |
| SECURITY-11 — isolamento da lógica crítica | ✅ Autorização em `lib/auth.ts` e `lib/db/professor/` |
| SECURITY-15 — falha fecha o acesso | ✅ Definido em S-03 |

### Conformidade com extensões

**Segurança (modo completo)** — nesta fase:

| Regra | Situação |
| ----- | -------- |
| SECURITY-08 Controle de acesso na aplicação | ✅ Guardas por operação, projeção mínima, defesa em três camadas |
| SECURITY-11 Design seguro | ✅ Lógica de autorização isolada. ⚠️ **Rate limiting ainda pendente** — devido em NFR Design |
| SECURITY-13 Integridade de dados | ✅ Auditoria com autor e data/hora em toda alteração crítica |
| SECURITY-14 Alertas e retenção | ⚠️ Registro definido; **alertas e retenção de 90 dias pendentes** — devidos em Infrastructure Design |
| SECURITY-15 Exceções e padrões seguros | ✅ S-03 define falha fechada e mensagem genérica |
| SECURITY-01, 03, 04, 05, 09 | Devidas em NFR Design e Infrastructure Design |
| SECURITY-02, 06, 07 | ⚪ N/A — arquitetura serverless gerenciada |
| SECURITY-10 Cadeia de suprimentos | ⚠️ Pendente — devida em NFR Requirements |
| SECURITY-12 Autenticação | ✅ Sessão, força bruta e guardas definidas. ⚠️ **MFA administrativo pendente** — devido em NFR Requirements |

Sem findings bloqueantes **nesta fase**. As quatro pendências permanecem registradas com o
estágio em que passam a bloquear.

**PBT (modo Parcial)** — PBT-01 (identificação de propriedades) é formalmente avaliada em
Functional Design, mas os 31 métodos puros já estão marcados e as propriedades candidatas
anotadas em `component-methods.md`. PBT-09 (escolha do framework) é devida em NFR Requirements.
Sem findings bloqueantes.

---

## 7. O que fica para Functional Design

Este estágio definiu **quais componentes existem, o que cada um faz e como se relacionam**.
Permanecem para Functional Design, por unidade:

- Regras de negócio detalhadas de cada método
- Esquema de banco de dados completo, com índices e restrições
- Identificação formal de propriedades testáveis (PBT-01)
- Casos de borda e cenários de erro por operação
- Modelo de dados de auditoria
