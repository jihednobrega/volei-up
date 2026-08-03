# Execution Plan — Sistema de Gestão da Escola de Vôlei UP

**Estágio**: INCEPTION — Workflow Planning
**Gerado em**: 2026-07-31T19:04:51Z
**Contexto carregado**: `requirements.md` (51 RF, 26 RNF, 7 invariantes),
`requirement-verification-questions.md`, `requirements-clarification-questions.md`,
`stories.md` (20 histórias), `personas.md` (3 personas)

---

## 1. Análise detalhada

### 1.1 Escopo de transformação

**Não aplicável** — projeto greenfield. Não há sistema existente a transformar, nem componentes
relacionados a atualizar.

### 1.2 Avaliação de impacto

| Área | Impacto | Descrição |
| ---- | ------- | --------- |
| **Mudanças voltadas ao usuário** | ✅ Sim | Sistema inteiro é voltado ao usuário. Substitui o método de trabalho atual (planilhas) de dois perfis distintos |
| **Mudanças estruturais** | ✅ Sim | Arquitetura criada do zero: aplicação Next.js App Router, banco relacional, autenticação com dois papéis |
| **Modelo de dados** | ✅ Sim | Esquema inteiramente novo. Entidade central é a **matrícula**, que carrega dias, valor e vencimento (INV-01, INV-02, INV-03) |
| **Interfaces e contratos** | ✅ Sim | Server Actions e consultas novas. Contrato de dados do papel `PROFESSOR` é uma allow list de dois campos (INV-06) |
| **Impacto em NFR** | ✅ Sim | Segurança em modo bloqueante, LGPD com dados de menores e CPF, desempenho mobile, correção monetária |

### 1.3 Avaliação de risco

| Dimensão | Nível | Justificativa |
| -------- | ----- | ------------- |
| **Risco geral** | 🟡 **Médio** | — |
| Complexidade de rollback | 🟢 Fácil | Nada em produção. Não há sistema legado a quebrar, nem dado de usuário a preservar |
| Complexidade de teste | 🟠 Moderada-Alta | Regras condicionais em preço, matrícula multi-dia e isenção; restrição de acesso que precisa ser verificada na resposta do servidor |
| Incerteza | 🟡 Média | 7 informações do cliente ainda pendentes (seção 11 dos requisitos), nenhuma bloqueando design |

**Fatores que elevam o risco**: dados pessoais de menores e CPF de terceiros (exposição legal);
sistema é fonte de verdade financeira do cliente; contrato de preço fechado, o que torna
mudança de escopo custosa.

**Fatores que reduzem o risco**: greenfield sem legado; escala pequena e bem conhecida
(~400 alunos); requisitos e histórias validados e sem ambiguidade aberta; invariantes
formalizados antes do design.

---

## 2. Visualização do fluxo

```mermaid
flowchart TD
    Start(["Solicitacao do Usuario"])

    subgraph INCEPTION["INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>COMPLETED</b>"]
        RE["Reverse Engineering<br/><b>SKIPPED</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>COMPLETED</b>"]
        WP["Workflow Planning<br/><b>IN PROGRESS</b>"]
        AD["Application Design<br/><b>EXECUTE</b>"]
        UG["Units Generation<br/><b>EXECUTE</b>"]
    end

    subgraph CONSTRUCTION["CONSTRUCTION PHASE"]
        FD["Functional Design<br/>por unidade<br/><b>EXECUTE 4x</b>"]
        NFRA["NFR Requirements<br/>somente U1<br/><b>EXECUTE 1x</b>"]
        NFRD["NFR Design<br/>somente U1<br/><b>EXECUTE 1x</b>"]
        ID["Infrastructure Design<br/>somente U1<br/><b>EXECUTE 1x</b>"]
        CG["Code Generation<br/>por unidade<br/><b>EXECUTE 4x</b>"]
        BT["Build and Test<br/><b>EXECUTE</b>"]
    end

    subgraph OPERATIONS["OPERATIONS PHASE"]
        OPS["Operations<br/><b>PLACEHOLDER</b>"]
    end

    Start --> WD
    WD --> RE
    RE --> RA
    RA --> US
    US --> WP
    WP --> AD
    AD --> UG
    UG --> FD
    FD --> NFRA
    NFRA --> NFRD
    NFRD --> ID
    ID --> CG
    CG --> BT
    BT --> OPS
    OPS --> End(["Concluido"])

    style WD fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style US fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style WP fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style CG fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BT fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RE fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style OPS fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style AD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style UG fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style FD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRA fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style ID fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style INCEPTION fill:#BBDEFB,stroke:#1565C0,stroke-width:3px,color:#000
    style CONSTRUCTION fill:#C8E6C9,stroke:#2E7D32,stroke-width:3px,color:#000
    style OPERATIONS fill:#FFF59D,stroke:#F57F17,stroke-width:3px,color:#000
    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000

    linkStyle default stroke:#333,stroke-width:2px
```

### Alternativa em texto

```text
INCEPTION
  Workspace Detection ......... COMPLETED
  Reverse Engineering ......... SKIPPED   (greenfield)
  Requirements Analysis ....... COMPLETED
  User Stories ................ COMPLETED
  Workflow Planning ........... IN PROGRESS
  Application Design .......... EXECUTE
  Units Generation ............ EXECUTE

CONSTRUCTION  (loop por unidade de trabalho, 4 unidades)
  Functional Design ........... EXECUTE   4x  (uma por unidade)
  NFR Requirements ............ EXECUTE   1x  (somente na unidade 1)
  NFR Design .................. EXECUTE   1x  (somente na unidade 1)
  Infrastructure Design ....... EXECUTE   1x  (somente na unidade 1)
  Code Generation ............. EXECUTE   4x  (uma por unidade)
  Build and Test .............. EXECUTE   1x  (apos todas as unidades)

OPERATIONS
  Operations .................. PLACEHOLDER
```

---

## 3. Fases a executar

### 🔵 INCEPTION PHASE

- [x] **Workspace Detection** — COMPLETED
- [x] **Reverse Engineering** — SKIPPED
  - **Justificativa**: projeto greenfield. Nenhum código de aplicação no workspace
- [x] **Requirements Analysis** — COMPLETED
- [x] **User Stories** — COMPLETED
- [x] **Workflow Planning** — IN PROGRESS
- [ ] **Application Design** — ✅ **EXECUTE**
  - **Justificativa**: todos os quatro critérios de execução são atendidos. Não existe
    nenhum componente ainda; o modelo de domínio precisa ser definido antes de qualquer
    código. As regras de negócio de matrícula multi-dia, tabela de preços por quantidade de
    dias e allow list do professor exigem desenho explícito de componentes e suas
    responsabilidades. Pular esta etapa colocaria decisões estruturais dentro da geração de
    código, onde elas ficariam implícitas e caras de mudar
- [ ] **Units Generation** — ✅ **EXECUTE**
  - **Justificativa**: novos modelos de dados, novas operações de servidor e lógica de
    negócio complexa — três critérios atendidos. Além disso, o fatiamento em unidades tem
    valor contratual direto: as unidades devem coincidir com os quatro marcos de entrega da
    proposta comercial, permitindo que o cliente veja resultado a cada duas semanas em vez
    de esperar oito

### 🟢 CONSTRUCTION PHASE

Execução em loop por unidade de trabalho. As unidades definitivas serão definidas em Units
Generation; a previsão abaixo orienta o planejamento.

- [ ] **Functional Design** — ✅ **EXECUTE, uma vez por unidade (4x)**
  - **Justificativa**: novos modelos de dados e lógica de negócio não trivial em todas as
    unidades. É também onde a regra PBT-01 é aplicada — a identificação de propriedades
    testáveis é obrigatória e acontece aqui
- [ ] **NFR Requirements** — ✅ **EXECUTE, somente na unidade 1**
  - **Justificativa de executar**: existem requisitos de desempenho, segurança em modo
    bloqueante e observabilidade. É onde a regra PBT-09 exige a escolha do framework de
    testes de propriedade, e onde SECURITY-12 (MFA administrativo) precisa ser endereçado
  - **Justificativa de restringir à unidade 1**: a aplicação é única, com uma stack e um
    modelo de implantação. Repetir esta etapa nas unidades 2, 3 e 4 produziria artefatos
    substancialmente idênticos, contrariando o princípio adaptativo de executar apenas
    estágios que agregam valor
- [ ] **NFR Design** — ✅ **EXECUTE, somente na unidade 1**
  - **Justificativa**: os padrões de NFR (autorização, validação, tratamento de erro,
    rate limiting por SECURITY-11) são transversais e definidos uma vez, aplicando-se a
    todas as unidades
- [ ] **Infrastructure Design** — ✅ **EXECUTE, somente na unidade 1**
  - **Justificativa**: há infraestrutura real a especificar — hospedagem, banco gerenciado
    com backup, retenção de logs e alertas (SECURITY-14, pendência registrada em
    Requirements Analysis). É definida uma vez para todo o sistema
- [ ] **Code Generation** — ✅ **EXECUTE, uma vez por unidade (4x)** *(sempre executa)*
  - **Justificativa**: implementação é o objetivo do projeto
- [ ] **Build and Test** — ✅ **EXECUTE, uma vez ao final** *(sempre executa)*
  - **Justificativa**: build, execução de testes e verificação de integração entre unidades

### 🟡 OPERATIONS PHASE

- [ ] **Operations** — PLACEHOLDER
  - **Justificativa**: estágio ainda não implementado no AI-DLC. Implantação e monitoramento
    tratados em Infrastructure Design e Build and Test

---

## 4. Unidades de trabalho previstas

> Proposta preliminar. A definição formal ocorre em Units Generation.
> O alinhamento com os marcos comerciais é deliberado.

| Unidade | Conteúdo | Histórias | Marco comercial |
| ------- | -------- | --------- | --------------- |
| **U1 — Fundação e acesso** | Projeto, banco, autenticação, dois papéis, gestão de usuários, auditoria | US-01, US-02, US-03, US-20 | Marco 1 (semana 2) |
| **U2 — Cadastros e aula do dia** | Alunos, turmas, tabela de preços, matrícula com dias, lista da aula | US-04 a US-13, US-19 | Marco 2 (semana 4) |
| **U3 — Financeiro** | Pagamentos, taxa de matrícula, despesas | US-11, US-14, US-15 | Marco 3 (semana 6) |
| **U4 — Cobrança e relatórios** | Vencimentos, aviso por `wa.me`, relatórios, inadimplência | US-16, US-17, US-18 | Marco 4 (semana 8) |

**Sequência obrigatória**: U1 → U2 → U3 → U4. As dependências são reais: sem autenticação e
papéis (U1) nada é acessível; sem matrícula (U2) não há o que cobrar; sem pagamentos e
despesas (U3) não há o que relatar.

Ao final de **U2 o professor já usa o sistema em produção** — a dor operacional dele é
resolvida na metade do prazo.

---

## 5. Cronograma estimado

| Item | Valor |
| ---- | ----- |
| Estágios já concluídos | 4 (Workspace Detection, Reverse Engineering pulado, Requirements Analysis, User Stories) |
| Estágios restantes com portão de aprovação | **14** |
| Detalhamento | Application Design (1), Units Generation (1), Functional Design (4), NFR Requirements (1), NFR Design (1), Infrastructure Design (1), Code Generation (4), Build and Test (1) |
| Duração estimada de desenvolvimento | 8 semanas em tempo integral, conforme `docs/proposta-comercial.md` |

**Observação sobre o custo dos portões**: caso NFR Requirements, NFR Design e Infrastructure
Design fossem executados por unidade, como o loop padrão prevê, seriam 9 portões adicionais
produzindo artefatos redundantes. A restrição à unidade 1 é uma aplicação direta do princípio
adaptativo do AI-DLC.

---

## 6. Critérios de sucesso

**Objetivo principal**: substituir o controle em planilhas por um sistema confiável, operável
pelo celular, com acesso segregado entre dono e professores.

**Entregáveis**

- Aplicação Next.js funcional, mobile-first, implantada e acessível
- Banco de dados com backup automático
- Dois perfis de acesso, com a allow list do professor aplicada no servidor
- Controle financeiro com receitas, despesas, relatórios por turma e inadimplência
- Suíte de testes cobrindo os fluxos críticos
- Instruções de build, teste e implantação

**Portões de qualidade**

| Portão | Critério |
| ------ | -------- |
| Cobertura de testes | Mínimo de 70% em testes unitários (RNF-20) |
| Correção monetária | Testes obrigatórios sobre somatórias; nenhum valor em ponto flutuante (INV-04, RNF-07) |
| Autorização | Teste que falha se resposta ao professor contiver campo fora da allow list (RNF-22) |
| Segurança | Todas as regras SECURITY aplicáveis conformes; pendências SECURITY-10, 11, 12 e 14 resolvidas nos estágios de NFR e Infraestrutura |
| PBT (modo Parcial) | PBT-02, 03, 07, 08 e 09 conformes |
| CI | Lint, verificação de tipos e testes unitários passando (RNF-24) |
| Aceite do usuário | O dono opera o lançamento de pagamento sem suporte após uma sessão de treino |

---

## 7. Riscos ativos do plano

| Risco | Mitigação no plano |
| ----- | ------------------ |
| 7 informações do cliente pendentes | Não bloqueiam design nem código. Bloqueiam a entrada em produção — devem ser cobradas em paralelo às unidades U1 e U2 |
| Escopo cresceu após as respostas de requisitos (~8 a 12 dias além do estimado) | Precisa ser resolvido comercialmente **antes** de Code Generation, não depois |
| Pendências de segurança (SECURITY-10, 11, 12, 14) | Endereçadas em NFR Requirements, NFR Design e Infrastructure Design, todas na unidade 1. Bloqueantes lá |
| Adoção pelo dono, de perfil técnico baixo | US-14 e US-19 têm critério explícito de 3 toques. Validação com o usuário real prevista no aceite |
