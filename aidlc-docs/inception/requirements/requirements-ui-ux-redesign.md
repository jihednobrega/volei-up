# Requisitos — Ciclo de Redesign de UI/UX

**Estágio**: INCEPTION — Requirements Analysis
**Ciclo**: Redesign de UI/UX sobre a aplicação existente (2º ciclo do projeto)
**Profundidade**: Comprehensive
**Gerado em**: 2026-08-03T21:00:00Z
**Fontes**: `aidlc-docs/inception/ui-ux-audit/audit-report.md`, `requirement-verification-questions-ui-ux.md`, `requirement-verification-questions-ui-ux-round2.md`

---

## 1. Análise de intenção

| Aspecto | Avaliação |
| ------- | --------- |
| **Solicitação** | "Preciso que o layout esteja avançado e profissional, sem esquecer de ativar um filtro anti-ia, que deve buscar por padrões mais usados em layouts feitos por IA e evitá-los" |
| **Tipo** | Enhancement — redesign de UI/UX sobre código existente |
| **Clareza** | Clara — respaldada por auditoria completa com evidência `arquivo:linha` |
| **Escopo** | System-wide — `globals.css`, 7 primitivos de `ui/`, 21 componentes de `app/`, layouts e 14 rotas |
| **Complexidade** | Moderada |
| **Profundidade adotada** | **Comprehensive** |

**Justificativa da profundidade**: a mudança toca todas as telas de um sistema de cliente já em prontidão de produção; envolve 5 falhas WCAG 2.2 AA reais, das quais 2 de nível A; e a Fase 2 reescreve markup em ~70 pontos contra uma suíte de 582 testes verdes. Erro aqui é regressão visível ao cliente, não defeito interno.

**Nota de ciclo**: este é o segundo ciclo do projeto. O primeiro (2026-07-31 a 2026-08-03) construiu as units U1–U4 e está registrado em `requirements.md`. Este documento **não o substitui** — acrescenta requisitos de interface a um sistema cujo comportamento funcional já está especificado e implementado.

---

## 2. Contexto e origem

A auditoria conduzida pelo agente `ui-ux-designer` estabeleceu um veredito que orienta todo este ciclo:

> Este **não** é um projeto de layout gerado por IA. O que falta é a camada seguinte: a `@theme` cobre cor mas não cobre tipografia, raio, sombra, elevação nem breakpoint, e por isso 100% da escala visual do produto ainda é a default do Tailwind.

O problema, portanto, **não é estético e sim estrutural**. O produto tem identidade visual real (marinho `#102544` + coral `#FD6B5E`, com contraste calculado à mão e documentado em `globals.css:10-20`), copy de domínio exemplar, e decisões de acessibilidade acima da média (zoom não bloqueado, `<dialog>` nativo, `data-testid` imposto pelo type-checker). O que não existe é o sistema em volta dessa identidade.

**Filtro anti-IA — placar da auditoria**: 8 de 13 padrões confirmadamente ausentes, 3 presentes, 2 parciais. Os presentes são tipografia sem personalidade, `max-w-3xl` como único recurso de layout, e simetria total.

---

## 3. Decisões tomadas

Registro das 13 questões respondidas, que são vinculantes para os estágios seguintes.

| # | Decisão | Resposta |
| - | ------- | -------- |
| 1 | Fonte institucional (pendência I-05) | **Archivo + Archivo Expanded** via `next/font`, self-hosted |
| 2 | Rampa de neutros própria + superfície recuada | **Autorizada** |
| 3 | Breakpoint `md` (itens 3.3 e 3.4) | **Ambos** — densidade de lista e arquétipos de largura |
| 4 | Confirmação de operação concluída | **Todos os 6 fluxos** |
| 5 | `lucide-react` | **Conjunto fechado de 8 ícones**, só estado e método |
| 6 | Escopo de execução | **Todas as 4 fases** (28 itens) |
| 7 | Ajuste de testes afetados | **Permitido**, preservando a asserção de comportamento e listando cada ajuste |
| 8 → 13 | Verificação visual | **Conferência em tela ao fim de cada fase**, antes do gate |
| 9 | Configuração de extensões | **Revisada** para este ciclo |
| 10 | Security Baseline | **Aplicado** — regras aplicáveis bloqueantes |
| 11 | Property-Based Testing | **Pulado neste ciclo** — nenhum teste existente é removido |
| 12 | Resiliency Baseline | **Pulado** |

**Divergência registrada**: na Questão 4 a recomendação técnica era **B** (somente o fluxo de pagamento). O usuário escolheu **A** (os 6 fluxos), decisão defensável por consistência. Prossegue-se com A.

---

## 4. Requisitos funcionais

### 4.1 Fundação do sistema de design

| ID | Requisito | Origem |
| -- | --------- | ------ |
| **RF-UI-01** | O `@theme` deve declarar tokens de tipografia (`--text-*`, `--font-weight-*`), raio (`--radius-*`), sombra (`--shadow-*`) e espaçamento nomeado por relação, além dos tokens de cor já existentes | Auditoria eixo 1 |
| **RF-UI-02** | A escala tipográfica deve produzir razão h1→h2 de no mínimo **1,5** (hoje 1,11) | Auditoria eixo 2, problema 1 |
| **RF-UI-03** | Nenhum texto renderizado pode ficar abaixo de **13px** (hoje os badges usam 12px) | Auditoria eixo 2, problema 4 |
| **RF-UI-04** | Valor monetário deve ter tratamento tipográfico próprio, distinto do corpo de texto, em dois níveis: valor de linha e valor-resultado | Auditoria eixo 2, problema 2 |
| **RF-UI-05** | Todo valor monetário renderizado deve usar `tabular-nums`, garantido por componente e não por convenção | Auditoria eixo 2, problema 3 |
| **RF-UI-06** | A fonte institucional deve ser Archivo + Archivo Expanded, self-hosted via `next/font`, sem requisição a host externo | Decisão Q1 |
| **RF-UI-07** | Deve existir superfície recuada (`--color-surface-sunken`) como fundo do app, de modo que o card se distinga por diferença de plano e não por borda | Decisão Q2, auditoria eixo 3.3 |
| **RF-UI-08** | Devem existir **três níveis declarados de elevação** com propósito distinto: repouso, fixo e sobreposto. O modal não pode ser visualmente idêntico a um card | Auditoria eixo 1 |
| **RF-UI-09** | Devem existir pares de superfície para os quatro estados semânticos (danger, success, warning, info) | Auditoria eixo 3 |

### 4.2 Kit de componentes

| ID | Requisito | Elimina |
| -- | --------- | ------- |
| **RF-UI-10** | Deve existir componente `Alert` com tons semânticos, `role="alert"` para danger/warning e `role="status"` para success/info | ~27 reimplementações em 2 variantes divergentes |
| **RF-UI-11** | Devem existir `SelectField`, `SearchField` e `TextareaField` espelhando a API e a acessibilidade de `Field.tsx` | 8 campos hoje sem `aria-invalid`/`aria-describedby` |
| **RF-UI-12** | Deve existir componente `Card` com raio e elevação padronizados | 13 reimplementações, 2 raios divergentes |
| **RF-UI-13** | Deve existir componente `Badge` de status com tom semântico | 6 reimplementações idênticas |
| **RF-UI-14** | Deve existir componente `Callout` diferenciando informação, aviso e sucesso | 7 reimplementações, todas cinza |
| **RF-UI-15** | Deve existir `LinkButton` compartilhando as variantes de `Button` | 6 botões escritos à mão |
| **RF-UI-16** | Deve existir `PageHeader` cobrindo os dois formatos (título+ação, voltar+título) | 9 reimplementações |
| **RF-UI-17** | Deve existir componente `Money` encapsulando `formatBRL` com `tabular-nums` obrigatório | Garante RF-UI-05 |
| **RF-UI-18** | Todo componente novo do kit deve exigir `data-testid` na assinatura, imposto pelo type-checker | Regra existente, preservada |

### 4.3 Estados e comportamento

| ID | Requisito | Origem |
| -- | --------- | ------ |
| **RF-UI-19** | Toda rota dinâmica deve ter `loading.tsx` com skeleton na **forma do conteúdo esperado**, não spinner | Auditoria eixo 6 — hoje ausente em todas as 12 rotas |
| **RF-UI-20** | Deve existir `not-found.tsx` em pt-BR, com copy no tom do produto e caminho de volta | Auditoria eixo 6 — `notFound()` é chamado de 5 lugares e cai na tela do Next em inglês |
| **RF-UI-21** | Operação concluída com sucesso deve produzir confirmação efêmera com `role="status"` nos 6 fluxos identificados | Decisão Q4 |
| **RF-UI-22** | A confirmação do fluxo de pagamento deve nomear o aluno e o valor lançado | Auditoria eixo 6 — hoje redireciona sem sinal de gravação |
| **RF-UI-23** | O retorno do passo 2 ao passo 1 do fluxo de pagamento deve ser um controle com alvo de 44px, não um link de 14px | Auditoria eixo 8 |
| **RF-UI-24** | A convenção de hover deve ser única em todo o produto: **escurecer** | Auditoria eixo 6 — hoje `accent-300` (clareia) e `accent-500` (escurece) coexistem |

### 4.4 Layout e densidade

| ID | Requisito | Origem |
| -- | --------- | ------ |
| **RF-UI-25** | Devem existir dois arquétipos de largura: **Tarefa** (40rem) e **Mesa** (78rem), atribuídos por rota | Decisão Q3, auditoria eixo 4.2 |
| **RF-UI-26** | Listas devem ter dois modos: cartão empilhado abaixo de `md` (inalterado) e linha densa a partir de `md` | Decisão Q3, auditoria eixo 4.4 |
| **RF-UI-27** | Ações reveladas na linha densa devem ser alcançáveis por teclado (`focus-within`), nunca só por hover | Acessibilidade |
| **RF-UI-28** | O ritmo vertical deve ser único e declarado por tokens de relação | Auditoria eixo 4.5 — hoje 4 ritmos para o mesmo nível |
| **RF-UI-29** | `pb-24` deve ser condicional ao mobile | Auditoria eixo 4.3 |

### 4.5 Ícones e movimento

| ID | Requisito | Origem |
| -- | --------- | ------ |
| **RF-UI-30** | Deve existir conjunto **fechado de 8 ícones**, exclusivo para estado e método de pagamento, sempre acompanhado de texto | Decisão Q5 |
| **RF-UI-31** | Ícone ou cor nunca podem ser o único indicador de informação | WCAG SC 1.4.1 |
| **RF-UI-32** | Devem receber transição os três pontos identificados: abertura do modal e os dois blocos condicionais que hoje saltam ~280px | Auditoria eixo 8 |
| **RF-UI-33** | Todo movimento deve respeitar `prefers-reduced-motion` | Regra existente em `globals.css:127-134`, preservada |

---

## 5. Requisitos não-funcionais

### 5.1 Acessibilidade — obrigatórios e bloqueantes

| ID | Requisito | Critério WCAG 2.2 |
| -- | --------- | ----------------- |
| **RNF-UI-01** | Borda de controle de formulário deve ter contraste ≥ **3:1** contra a superfície (hoje 1,93:1) | SC 1.4.11 AA |
| **RNF-UI-02** | Placeholder deve ter contraste ≥ **4,5:1** (hoje 3,08:1) | SC 1.4.3 AA |
| **RNF-UI-03** | O indicador de foco deve ser visível no elemento **visualmente** focado, não no input `sr-only` | SC 2.4.7 **nível A** |
| **RNF-UI-04** | Elemento focado não pode ser encoberto pelo header sticky | SC 2.4.11 AA |
| **RNF-UI-05** | Deve existir skip link para o conteúdo principal | SC 2.4.1 **nível A** |
| **RNF-UI-06** | A ordem de foco do header deve seguir a ordem lógica: navegação antes de sair | SC 2.4.3 A |
| **RNF-UI-07** | `input[type=checkbox]` não pode ser deformado pela regra global de altura mínima (hoje renderiza 20×44px) | SC 2.5.8 |
| **RNF-UI-08** | Todo campo deve ter erro associado programaticamente via `aria-invalid` e `aria-describedby` | SC 3.3.1 A |
| **RNF-UI-09** | Botão desabilitado deve permanecer legível — estado frequente durante `isPending` em 20+ formulários | Usabilidade |
| **RNF-UI-10** | Nenhuma regressão nas conformidades já atingidas: zoom não bloqueado, `lang="pt-BR"`, headings sem salto, `<dialog>` nativo, `aria-current`, `aria-labelledby` nas seções | Preservação |

### 5.2 Qualidade e verificação

| ID | Requisito |
| -- | --------- |
| **RNF-UI-11** | `pnpm typecheck`, `pnpm lint` e os 582 testes unitários devem permanecer verdes ao fim de cada fase |
| **RNF-UI-12** | Ajuste de teste é permitido desde que a asserção de comportamento permaneça intacta; cada ajuste deve ser listado no relatório da fase |
| **RNF-UI-13** | A aplicação deve ser **verificada em tela** ao fim de cada fase, antes do gate de aprovação |
| **RNF-UI-14** | Os 3 testes e2e de navegador devem permanecer verdes — em especial os que asseguram ausência de violação de CSP e que a senha não chega à URL |
| **RNF-UI-15** | Nenhum property test de domínio existente pode ser removido ou enfraquecido |

### 5.3 Segurança

| ID | Requisito |
| -- | --------- |
| **RNF-UI-16** | A introdução de `next/font` não pode exigir relaxamento do CSP. `style-src`/`font-src` devem continuar sem `unsafe-inline`, preservando o nonce por requisição e `'strict-dynamic'` (D-33, D-34) |
| **RNF-UI-17** | Nenhuma requisição a host externo pode ser introduzida — a fonte é self-hosted |
| **RNF-UI-18** | A reescrita de markup nos componentes de erro não pode introduzir renderização de conteúdo não confiável |

### 5.4 Preservação — o que o redesign não pode destruir

| ID | Requisito |
| -- | --------- |
| **RNF-UI-19** | A paleta de marca (marinho + coral) e a regra "coral leva texto marinho, nunca branco" permanecem intactas |
| **RNF-UI-20** | O coral permanece restrito à ação principal |
| **RNF-UI-21** | Toda a copy de domínio é preservada integralmente — é o ativo mais forte do produto |
| **RNF-UI-22** | A ordem de tela do `OwnerPanel`, definida por frequência de mudança e não por importância percebida, é preservada |
| **RNF-UI-23** | O fluxo de pagamento mantém a meta de três toques; nenhum passo novo pode ser inserido |
| **RNF-UI-24** | Alvos de toque de 44px são preservados no mobile |

---

## 6. Critérios de aceite do filtro anti-IA

Verificáveis por grep, não por opinião. **Nenhum pode passar a ocorrer** como resultado deste ciclo.

| # | Critério | Verificação | Estado atual |
| - | -------- | ----------- | ------------ |
| **AI-01** | Zero gradientes roxo/índigo→rosa | `grep -rE "from-(purple|violet|indigo)|to-(pink|purple)|gradient" src/` = 0 | ✅ 0 |
| **AI-02** | Zero cores `gray-*`/`slate-*` — todo neutro vem de token declarado | `grep -rE "\b(gray|slate|zinc|neutral)-[0-9]" src/` = 0 | ✅ 0 |
| **AI-03** | Zero `backdrop-blur` | `grep -r "backdrop-blur" src/` = 0 | ✅ 0 |
| **AI-04** | Zero `hover:scale-*` e zero `transition-all` | `grep -rE "hover:scale-|transition-all" src/` = 0 | ✅ 0 |
| **AI-05** | Zero emoji renderizado na UI | inspeção dos literais de JSX | ✅ 0 |
| **AI-06** | Raio e sombra sempre por token, nunca valor avulso | `grep -rE "rounded-(sm\|md\|lg\|xl\|2xl\|3xl)\b" src/` = 0 após a Fase 2 | ❌ 59 ocorrências |
| **AI-07** | Razão h1→h2 ≥ 1,5 | tokens `--text-title` / `--text-section` | ❌ 1,11 |
| **AI-08** | Mais de um breakpoint em uso, com largura por arquétipo | `grep -rE "\b(sm\|md\|lg):" src/` > 0 | ❌ 0 |
| **AI-09** | Ritmo vertical único por token de relação | ausência de `gap-3/4/5/6` avulso em container-raiz | ❌ 4 ritmos |
| **AI-10** | Nenhuma tela centraliza texto por falta de recurso de layout | `grep -r "text-center" src/app/login src/app/change-password` = 0 | ❌ 2 telas |
| **AI-11** | Copy permanece de domínio, zero placeholder genérico | inspeção | ✅ conforme |
| **AI-12** | Ícone nunca decorativo, sempre com texto | inspeção dos 8 ícones do conjunto fechado | ✅ n/a hoje |
| **AI-13** | Nenhum grid simétrico de cards de feature com ícone em quadrado colorido | inspeção | ✅ 0 |

**Regra de aceite**: os 8 critérios hoje ✅ devem continuar ✅. Os 5 hoje ❌ devem passar a ✅ ao fim do ciclo.

---

## 7. Rastreabilidade

| Fase | Itens do plano | Requisitos cobertos |
| ---- | -------------- | ------------------- |
| **1 — Fundação** | 1.1 a 1.8 | RF-UI-01 a 09, 17 · RNF-UI-01 a 07 · AI-06, AI-07 |
| **2 — Kit** | 2.1 a 2.8 | RF-UI-10 a 18, 24 · RNF-UI-08, 09 · AI-06 |
| **3 — Telas** | 3.1 a 3.7 | RF-UI-19 a 23, 25 a 27 · AI-08 |
| **4 — Refinamento** | 4.1 a 4.5 | RF-UI-28 a 33 · AI-09, AI-10 |

Rastreabilidade item-a-item com `arquivo:linha` está em `aidlc-docs/inception/ui-ux-audit/audit-report.md`, seção D.

---

## 8. Riscos

| ID | Risco | Probabilidade | Impacto | Mitigação |
| -- | ----- | ------------- | ------- | --------- |
| **R-01** | `next/font` colide com o CSP de nonce por requisição e quebra a aplicação | Média | **Alto** | RNF-UI-16 + os 3 testes e2e de navegador (RNF-UI-14) + verificação em tela (RNF-UI-13) |
| **R-02** | Reescrita de markup em ~70 pontos quebra testes que dependem de estrutura de DOM | **Alta** | Médio | `data-testid` obrigatório protege a maior parte; RNF-UI-12 autoriza ajuste com asserção preservada |
| **R-03** | Premissa não confirmada da auditoria estática gera correção errada | Média | Médio | RNF-UI-13 — conferência em tela a cada fase |
| **R-04** | A introdução do breakpoint `md` (itens G) degrada a experiência mobile | Baixa | Alto | RF-UI-26 congela o comportamento abaixo de `md`; RNF-UI-24 preserva os alvos de 44px |
| **R-05** | O redesign apaga decisões deliberadas documentadas em comentário de código | Média | Médio | RNF-UI-19 a 24 tratam-nas como requisito de preservação, não como código legado |
| **R-06** | O cliente rejeita Archivo depois de implementada | Baixa | Baixo | Tokens `--text-*` são independentes da família; trocar a fonte é alterar `--font-sans` e `--font-display` |

---

## 9. Configuração de extensões deste ciclo

| Extensão | Habilitada | Modo | Decidido em |
| -------- | ---------- | ---- | ----------- |
| `security/baseline` | **Sim** | Regras aplicáveis bloqueantes; demais marcadas N/A com justificativa por estágio | Requirements Analysis (ciclo UI/UX) |
| `testing/property-based` | **Não** | Pulada neste ciclo. **Nenhum property test existente é removido** — os 43+32 de domínio das units U1–U4 permanecem verdes e obrigatórios (RNF-UI-15) | Requirements Analysis (ciclo UI/UX) |
| `resiliency/baseline` | **Não** | — | Requirements Analysis (ciclo UI/UX) |

Esta configuração vale **apenas para o ciclo de UI/UX**. A configuração do ciclo original permanece registrada e inalterada para as units U1–U4.

---

## 10. Resumo

Este ciclo entrega **33 requisitos funcionais** e **24 não-funcionais**, verificados por **13 critérios de aceite do filtro anti-IA** mensuráveis por grep.

O eixo central é que o problema é **estrutural, não estético**: o produto tem identidade visual real e copy exemplar, mas nenhum sistema em volta — sem tokens de tipografia, raio, sombra ou elevação, sem um único breakpoint, e com ~70 reimplementações de 9 padrões que deveriam ser componentes.

Cinco falhas WCAG 2.2 AA reais (duas de nível A) e dois estados ausentes que hoje quebram caminhos ativos — nenhum `loading.tsx` e nenhum `not-found.tsx` — são tratados como requisitos bloqueantes, não como refinamento.
