# Execution Plan — Ciclo de Redesign de UI/UX

**Estágio**: INCEPTION — Workflow Planning
**Ciclo**: 2 (redesign de UI/UX sobre código existente)
**Gerado em**: 2026-08-03T22:05:00Z
**Base**: `requirements-ui-ux-redesign.md` · `stories-ui-ux.md` · `personas-ui-ux.md` · `ui-ux-audit/audit-report.md`

---

## 1. Resumo da análise detalhada

### 1.1 Escopo da transformação (brownfield)

| Aspecto | Avaliação |
| ------- | --------- |
| **Tipo de transformação** | **Camada de aplicação apenas** — nenhuma mudança arquitetural |
| **Mudanças primárias** | Sistema de design (tokens), 10 primitivos novos no kit, 2 estados de rota ausentes, 1 breakpoint, 1 mudança de comportamento pós-operação |
| **Componentes relacionados** | `src/app/globals.css`, `src/components/ui/`, `src/components/app/`, layouts e rotas de `src/app/(app)/` |
| **Infraestrutura** | **Nenhuma mudança** — sem alteração de deploy, banco, rede ou ambiente |
| **Dependências** | Uma adição (`next/font`, já embutido no Next 15) e uma decisão sobre `lucide-react`, já instalado |

### 1.2 Avaliação de impacto

| Área | Impacto | Descrição |
| ---- | ------- | --------- |
| **Mudanças visíveis ao usuário** | ✅ **Sim** | 14 rotas, todas as telas do produto |
| **Mudanças estruturais** | ⚠️ **Parcial** | Nenhuma mudança de arquitetura. O kit `ui/` cresce de 7 para 17 primitivos, e ~70 pontos de markup passam a consumi-los |
| **Modelo de dados** | ❌ Não | Nenhuma alteração em Prisma, schema ou migração |
| **API / contratos** | ❌ Não | Server actions, rotas de API e assinaturas de domínio inalteradas |
| **Impacto em NFR** | ✅ **Sim** | 8 requisitos de acessibilidade bloqueantes; 3 de segurança relativos ao CSP |

**Camada de aplicação**: alterações de código em CSS, componentes e layouts; uma dependência de fonte; ajustes em testes que dependem de estrutura de DOM.
**Camada de infraestrutura**: nenhuma.
**Camada de operações**: nenhuma. O item 3.1 (`loading.tsx`) melhora percepção de latência, mas não altera monitoramento, log ou alarme.

### 1.3 Relacionamento entre componentes

```text
Componente primário:      src/app/globals.css  (a fundação de tokens)
                                  |
                                  v
Componentes compartilhados:  src/components/ui/   (7 existentes + 10 novos)
                                  |
                                  v
Componentes dependentes:     src/components/app/  (21 componentes de tela)
                                  |
                                  v
Componentes de suporte:      src/app/(app)/*      (layouts e 14 rotas)

Componentes NÃO afetados:    src/lib/domain, src/lib/actions, src/lib/db,
                             src/lib/schemas, prisma/, middleware.ts
```

| Componente | Tipo de mudança | Motivo | Prioridade |
| ---------- | --------------- | ------ | ---------- |
| `globals.css` | **Maior** | Fundação de tokens; tudo depende dela | 🔴 Crítica |
| `src/components/ui/` | **Maior** | 10 primitivos novos + 3 ajustes de craft | 🔴 Crítica |
| `src/components/app/` | **Menor** | Consome os primitivos; ~70 pontos de substituição | 🟠 Importante |
| `src/app/(app)/` layouts e rotas | **Menor** | Largura por arquétipo, `loading.tsx`, `not-found.tsx` | 🟠 Importante |
| `src/app/layout.tsx` | **Configuração** | `next/font` e superfície recuada | 🔴 Crítica |
| `package.json` | **Configuração** | Decisão sobre `lucide-react` | 🟢 Opcional |
| Testes unitários e e2e | **Menor** | Ajuste onde dependem de classe ou DOM | 🟠 Importante |

### 1.4 Avaliação de risco

**Nível de risco: ALTO** — elevado de Médio após verificação, ver correção abaixo.

| Dimensão | Avaliação |
| -------- | --------- |
| **Complexidade de rollback** | **Difícil** — **o workspace não é um repositório git**. Não existe mecanismo de reversão |
| **Complexidade de teste** | **Moderada** — 582 testes unitários e 3 e2e cobrem; o que não cobrem é justamente julgamento visual, endereçado pela verificação em tela |
| **Incógnitas** | **Moderadas** — a auditoria é estática e declara suas próprias premissas não confirmadas |

### ⚠️ Correção de premissa

A primeira versão deste documento classificou o risco como **Médio**, apoiada na afirmação de que
"o rollback é um `git revert`". **Essa afirmação estava errada.**

Verificação executada em 2026-08-03: `git rev-parse --is-inside-work-tree` retorna
`fatal: not a git repository`. O workspace tem `.gitignore` e `.github/`, o que sugere intenção de
versionamento, mas **não há `.git/`**. Nenhum commit existe.

**Consequência**: o ciclo reescreve markup em ~70 pontos, altera a fundação de CSS da qual tudo
depende e mexe em ~35 arquivos, **sem nenhum ponto de retorno**. Se uma unidade sair errada, não há
como voltar ao estado anterior — só refazer à mão.

Isso atende a definição de risco **Alto**: impacto em todo o sistema, rollback complexo. As demais
observações permanecem válidas — não há migração de dados, contrato quebrado nem mudança de infra,
e R-01 já se materializou uma vez neste código em 2026-08-03, quando `tsc`, 582 testes, `next build`
e `curl` passaram enquanto a aplicação inteira estava não-interativa.

**Mitigação obrigatória antes da fase de construção**: inicializar o repositório e registrar o
estado atual como commit base, de modo que cada unidade tenha um ponto de reversão. Com isso, o
risco volta para Médio. Sem isso, permanece Alto e assim deve ser tratado.

---

## 2. Visualização do fluxo

```mermaid
flowchart TD
    Start(["Pedido: layout avancado com filtro anti-IA"])

    subgraph INCEPTION["INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>COMPLETED</b>"]
        RE["Reverse Engineering<br/><b>SKIPPED</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>COMPLETED</b>"]
        WP["Workflow Planning<br/><b>COMPLETED</b>"]
        AD["Application Design<br/><b>SKIP</b>"]
        UG["Units Generation<br/><b>EXECUTE</b>"]
    end

    subgraph CONSTRUCTION["CONSTRUCTION PHASE"]
        FD["Functional Design<br/>somente U6<br/><b>EXECUTE 1x</b>"]
        NFRA["NFR Requirements<br/><b>SKIP</b>"]
        NFRD["NFR Design<br/><b>SKIP</b>"]
        ID["Infrastructure Design<br/><b>SKIP</b>"]
        CG["Code Generation<br/><b>EXECUTE 4x</b>"]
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
    FD --> CG
    CG --> BT
    BT --> OPS
    OPS --> End(["Ciclo 2 completo"])

    style WD fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style US fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style WP fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style CG fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BT fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style UG fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style FD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style RE fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style AD fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style NFRA fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style NFRD fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style ID fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style OPS fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000

    linkStyle default stroke:#333,stroke-width:2px
```

### Alternativa em texto

```text
INCEPTION
  Workspace Detection ....... COMPLETED
  Reverse Engineering ....... SKIPPED   (substituido pela auditoria de UI/UX)
  Requirements Analysis ..... COMPLETED (33 RF + 24 RNF + 13 criterios anti-IA)
  User Stories .............. COMPLETED (11 historias, 4 criticas, persona P-04)
  Workflow Planning ......... COMPLETED (este documento)
  Application Design ........ SKIP      (nenhum componente de dominio novo)
  Units Generation .......... EXECUTE   (4 unidades = 4 fases do plano)

CONSTRUCTION  (laco por unidade: U5 -> U6 -> U7 -> U8)
  Functional Design ......... EXECUTE somente em U6 (API dos 10 primitivos)
  NFR Requirements .......... SKIP      (NFRs ja escritos; stack inalterada)
  NFR Design ................ SKIP      (decorre do anterior)
  Infrastructure Design ..... SKIP      (nenhuma mudanca de infraestrutura)
  Code Generation ........... EXECUTE 4x (uma por unidade)
  Build and Test ............ EXECUTE   (apos as 4 unidades)

OPERATIONS
  Operations ................ PLACEHOLDER
```

---

## 3. Estágios a executar e a pular

### INCEPTION

- [x] **Workspace Detection** — COMPLETED. Brownfield confirmado
- [x] **Reverse Engineering** — SKIPPED
  - **Justificativa**: a auditoria de UI/UX cobre a superfície de interface com evidência `arquivo:linha`, e a documentação do ciclo 1 cobre domínio, arquitetura e componentes. Engenharia reversa produziria artefato redundante
- [x] **Requirements Analysis** — COMPLETED
- [x] **User Stories** — COMPLETED
- [x] **Workflow Planning** — COMPLETED (este documento)
- [ ] **Application Design** — **SKIP**
  - **Justificativa**: o critério de execução pede componentes ou serviços novos, métodos e regras de negócio a definir, ou dependências entre componentes a esclarecer. **Nenhum se aplica.** Os 12 componentes de domínio (C-01 a C-12) e seus 75 métodos permanecem intactos; nenhuma regra de negócio muda; nenhuma dependência nova entre componentes de domínio surge. Os 10 primitivos novos são de apresentação, não de arquitetura — e o artefato correto para eles é o `frontend-components.md` da Functional Design, não o `application-design.md`
- [ ] **Units Generation** — **EXECUTE**
  - **Justificativa**: o critério lista "UI-only changes" como motivo de pular, mas isso mira mudanças pequenas de interface. Aqui há 28 itens com **grafo de dependências estrito** entre 4 fases, e a Questão 13 estabeleceu **conferência em tela ao fim de cada fase**. O laço por unidade da fase de construção fornece exatamente esse portão, estruturalmente. Sem unidades, a Code Generation vira um bloco único de 28 itens sem ponto de parada — o oposto do que foi aprovado

### CONSTRUCTION

- [ ] **Functional Design** — **EXECUTE apenas em U6**, SKIP em U5, U7 e U8
  - **Justificativa para U6**: os 10 primitivos do kit têm API de props da qual ~70 pontos de chamada dependem. Errar o contrato significa reescrever esses 70 pontos duas vezes. É o único lugar do ciclo onde a decisão de design ainda não está tomada, e o artefato `frontend-components.md` existe exatamente para isso
  - **Justificativa para pular U5, U7 e U8**: seu design já está integralmente especificado na seção C da auditoria, com valores concretos — hex de cada token, tamanho e entrelinha de cada degrau da escala, sombras completas, larguras dos arquétipos. Repetir isso em `functional-design.md` seria transcrição, não design
- [ ] **NFR Requirements** — **SKIP**
  - **Justificativa**: os 24 RNF-UI já estão escritos e aprovados nos requisitos. A stack não muda — sem seleção de tecnologia a fazer. Os 52 NFRs do ciclo 1 continuam válidos
- [ ] **NFR Design** — **SKIP**
  - **Justificativa**: decorre do anterior. Os 17 padrões e 7 componentes lógicos do ciclo 1 permanecem
- [ ] **Infrastructure Design** — **SKIP**
  - **Justificativa**: nenhuma mudança de infraestrutura. Os 3 ambientes e o custo de ~US$ 45/mês do ciclo 1 são idênticos após este ciclo
- [ ] **Code Generation** — **EXECUTE 4x** (obrigatório)
  - **Justificativa**: uma execução por unidade, cada uma com plano de passos e checkboxes
- [ ] **Build and Test** — **EXECUTE** (obrigatório)
  - **Justificativa**: verificação consolidada após as 4 unidades

### OPERATIONS

- [ ] **Operations** — PLACEHOLDER
  - **Nota**: o ciclo 1 parou aqui, aguardando aprovação. Este ciclo não altera essa situação

---

## 4. Unidades de trabalho propostas

As unidades espelham as 4 fases do plano da auditoria, preservando o grafo de dependências.

| Unidade | Nome | Itens | Histórias | Esforço | Depende de |
| ------- | ---- | ----- | --------- | ------- | ---------- |
| **U5** | Fundação | 1.1 a 1.8 | US-UI-06, 08, 09, 10 | 5P + 3M | — |
| **U6** | Kit de componentes | 2.1 a 2.8 | US-UI-11 | 3P + 5M | U5 |
| **U7** | Telas | 3.1 a 3.7 | US-UI-01, 02, 03, 04, 05, 07 | 2P + 3M + 2G | U6 |
| **U8** | Refinamento | 4.1 a 4.5 | — (escopo excluído) | 3P + 2M | U7 |

**Sequência**: U5 → U6 → U7 → U8, estritamente sequencial. Sem paralelismo — cada fase depende dos tokens ou componentes da anterior.

**Nota sobre US-UI-05**: única história que atravessa duas unidades (U5 para o componente, U7 para a aplicação nas telas). Declarada como exceção na tabela INVEST de `stories-ui-ux.md`.

**Nota sobre U8**: não tem história associada por decisão registrada — seu conteúdo é o escopo excluído (movimento, ritmo vertical, ícones, alinhamento de login). É verificado pelos critérios anti-IA AI-09 e AI-10, não por narrativa.

---

## 5. Sequência de mudança e coordenação

### Estratégia

- **Abordagem**: **Sequencial**, sem paralelismo
- **Caminho crítico**: `globals.css` (U5) bloqueia tudo. Os primitivos (U6) bloqueiam as telas (U7)
- **Pontos de coordenação**: os tokens de `@theme` são o contrato compartilhado entre as quatro unidades. A API de props dos primitivos é o contrato entre U6 e U7
- **Estratégia de teste**: por unidade — `pnpm typecheck && pnpm lint && pnpm test` ao fim de cada uma, mais `pnpm test:e2e` em U5 (por causa da fonte e do CSP) e em U7 (por causa da mudança de comportamento)
- **Estratégia de rollback**: **depende de versionamento que hoje não existe** (ver 1.4). Uma vez
  inicializado o repositório, cada unidade vira um ponto de reversão independente — e como não há
  migração nem mudança de contrato, reverter uma unidade não deixa estado inconsistente. Enquanto
  não houver repositório, **não há estratégia de rollback alguma**

### Portão por unidade

Ao fim de cada unidade, na ordem:

1. `pnpm typecheck` · `pnpm lint` · `pnpm test` verdes
2. `pnpm test:e2e` verde (obrigatório em U5 e U7; recomendado nas demais)
3. **Verificação em tela** — executar os passos do bloco de verificação das histórias da unidade
4. Relatório listando cada teste ajustado, conforme RNF-UI-12
5. Aprovação explícita antes da unidade seguinte

---

## 6. Inventário de esforço

| Unidade | P (≤2h) | M (≤1d) | G (>1d) | Itens |
| ------- | ------- | ------- | ------- | ----- |
| U5 | 5 | 3 | 0 | 8 |
| U6 | 3 | 5 | 0 | 8 |
| U7 | 2 | 3 | 2 | 7 |
| U8 | 3 | 2 | 0 | 5 |
| **Total** | **13** | **13** | **2** | **28** |

**Portões de aprovação restantes neste ciclo**: 10 — Units Generation (1), Functional Design de U6 (1), Code Generation (4, uma por unidade), Build and Test (1), mais os 3 já consumidos em Requirements, Stories e Workflow Planning.

**Sobre prazo**: não estimo calendário. O que determina a duração aqui é a cadência de aprovação e de conferência em tela, que depende de você, não do volume de código. O inventário de esforço acima é o dado honesto; convertê-lo em datas seria inventar precisão.

---

## 7. Critérios de sucesso

**Objetivo primário**: dar estrutura de sistema à identidade visual existente, sem destruí-la, corrigindo as falhas de acessibilidade e os estados ausentes.

### Entregáveis

- Sistema de tokens completo em `@theme`: tipografia, raio, sombra, elevação, espaçamento por relação
- Kit de 17 primitivos (7 existentes + 10 novos), eliminando ~70 reimplementações
- `loading.tsx` e `not-found.tsx` cobrindo as 12 rotas dinâmicas e os 5 caminhos de `notFound()`
- Um breakpoint com dois arquétipos de largura e dois modos de densidade de lista
- Confirmação de operação nos 6 fluxos

### Portões de qualidade

| Portão | Critério |
| ------ | -------- |
| **Anti-IA** | Os 8 critérios hoje ✅ continuam ✅; os 5 hoje ❌ passam a ✅ |
| **Acessibilidade** | As 5 falhas WCAG 2.2 AA corrigidas, 2 delas nível A. Nenhuma conformidade existente regride |
| **Testes** | 582 unitários, typecheck, lint e 3 e2e verdes ao fim de cada unidade |
| **Segurança** | Nenhum relaxamento de CSP. `style-src`/`font-src` sem `unsafe-inline` |
| **Preservação** | RNF-UI-19 a 24 verificados: paleta, coral restrito, copy, ordem do OwnerPanel, três toques, 44px |
| **Visual** | Conferência em tela executada e aprovada ao fim de cada unidade |

### Integração e prontidão operacional

- **Teste de integração**: os testes de integração especificados no ciclo 1 continuam pendentes de banco provisionado (DT-04). Este ciclo **não altera** essa dívida nem depende dela
- **Prontidão operacional**: inalterada. Nenhuma mudança em monitoramento, log ou alarme
