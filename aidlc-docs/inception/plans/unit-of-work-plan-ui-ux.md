# Unit of Work Plan — Ciclo de Redesign de UI/UX

**Estágio**: INCEPTION — Units Generation, Parte 1 (Planejamento)
**Gerado em**: 2026-08-03T22:20:00Z
**Base**: `execution-plan-ui-ux.md` · `stories-ui-ux.md` · `requirements-ui-ux-redesign.md` · `ui-ux-audit/audit-report.md`

**Cada questão traz a opção recomendada e a justificativa.** Responda preenchendo a letra após `[Answer]:`.

---

## Nota de pré-requisito não atendido

O estágio declara **Application Design como pré-requisito obrigatório**. Ele foi **pulado** neste
ciclo, com justificativa registrada no plano de execução: nenhum componente de domínio, método ou
regra de negócio novo — C-01 a C-12 e seus 75 métodos permanecem intactos.

A decomposição aqui **não deriva de design de componentes**, e sim do grafo de dependências de 28
itens da auditoria, que já é explícito e verificado. O pré-requisito existe para garantir que haja
base para decompor; essa base existe, só vem de outra fonte. Desvio registrado, não ignorado.

---

# Parte A — Questões

## Question 1 — Versionamento antes da construção ⚠️

**Descoberta que altera a avaliação de risco.** Verifiquei hoje: o workspace **não é um repositório
git**. `git rev-parse --is-inside-work-tree` retorna `fatal: not a git repository`. Existem
`.gitignore` e `.github/`, mas não existe `.git/`, e nenhum commit.

O plano de execução foi corrigido: o risco subiu de **Médio para Alto**, porque eu havia afirmado
que "o rollback é um `git revert`" — o que estava errado. Hoje **não há mecanismo de reversão nenhum**,
e este ciclo reescreve ~70 pontos de markup e a fundação de CSS da qual tudo depende.

Como proceder?

A) **Inicializar o repositório e registrar o estado atual como commit base antes de começar a
construção; cada unidade vira um commit** ✅ **(Recomendado)**

B) Inicializar o repositório mas deixar os commits por sua conta, fora do fluxo do AI-DLC

C) Prosseguir sem versionamento — aceitar que não há ponto de retorno

X) Other (please describe after [Answer]: tag below)

> **Recomendo A, e esta é a recomendação mais forte que fiz neste ciclo.** Não é preferência de
> processo: é a diferença entre "uma unidade saiu errada, volto ao commit anterior" e "uma unidade
> saiu errada, refaço 35 arquivos à mão a partir da memória".
>
> O projeto tem 582 testes, uma auditoria completa e quatro units documentadas — todo esse cuidado
> convive com a ausência de qualquer histórico. Com A, o risco volta para Médio e cada unidade ganha
> ponto de reversão independente. **Não vou inicializar repositório nem commitar nada sem sua
> autorização explícita** — é ação sobre o seu projeto, e é você quem decide.
>
> B é razoável se você prefere controlar os commits. C é defensável se este código é descartável,
> mas não parece ser o caso.

[Answer]: A

---

## Question 2 — Fronteira das unidades

O plano de execução propõe 4 unidades espelhando as 4 fases da auditoria. Confirma essa fronteira?

A) **Quatro unidades — U5 Fundação, U6 Kit, U7 Telas, U8 Refinamento** ✅ **(Recomendado)**

B) Três unidades — fundir U8 (Refinamento, 5 itens, 3P+2M) dentro de U7

C) Cinco unidades — dividir U7, que concentra os dois únicos itens de esforço G (3.3 densidade de lista e 3.4 arquétipos de largura)

X) Other (please describe after [Answer]: tag below)

> **Recomendo A**, porque a fronteira não foi desenhada por conveniência: ela segue o grafo de
> dependências da auditoria, onde cada fase consome o que a anterior produziu. Tokens → primitivos →
> telas → refinamento.
>
> **C tem mérito e quase recomendei.** U7 é a unidade mais pesada (2P+3M+2G) e é onde estão as duas
> mudanças mais arriscadas. O que me fez ficar em A: 3.3 e 3.4 são interdependentes — o arquétipo de
> largura só faz sentido com o modo de linha densa, e separá-los criaria uma unidade que termina num
> estado visualmente incoerente, difícil de aprovar na conferência em tela.
>
> B economiza um portão, mas U8 é o único lugar onde entram movimento e ícones; misturá-lo com as
> telas dilui a conferência visual de ambos.

[Answer]: A

---

## Question 3 — Numeração das unidades

O ciclo 1 entregou U1 a U4. Como numerar as deste ciclo?

A) **Continuar a sequência — U5, U6, U7, U8** ✅ **(Recomendado)**

B) Numerar por ciclo — U2-1, U2-2, U2-3, U2-4

C) Nomear sem número — Fundação, Kit, Telas, Refinamento

X) Other (please describe after [Answer]: tag below)

> **Recomendo A.** A sequência contínua deixa a história do projeto legível numa linha só: oito
> unidades, na ordem em que foram construídas. As unidades do ciclo 2 são tão reais quanto as do
> ciclo 1 — não são um anexo.
>
> B duplica informação que já está no documento. C perde a ordenação, que aqui é estrita e importa.

[Answer]: A

---

## Question 4 — Rigor do portão de teste por unidade

O plano prevê `typecheck` + `lint` + 582 testes ao fim de cada unidade, com `test:e2e` obrigatório
apenas em U5 (fonte e CSP) e U7 (mudança de comportamento).

A) **Manter: e2e obrigatório em U5 e U7, opcional nas demais** ✅ **(Recomendado)**

B) E2E obrigatório nas quatro unidades

C) E2E apenas ao final, na Build and Test

X) Other (please describe after [Answer]: tag below)

> **Recomendo A**, mas sem convicção forte — B é quase igualmente defensável e custa pouco.
>
> O raciocínio: os 3 testes e2e existentes cobrem login, ausência de violação de CSP e a senha não
> chegar à URL. Eles são sensíveis exatamente ao que U5 e U7 mexem. Em U6 (kit de componentes) e U8
> (movimento e ritmo) eles tendem a passar sem informar nada — rodá-los ali é custo sem sinal.
>
> Se você prefere previsibilidade a economia, escolha B: rodar sempre elimina a chance de eu julgar
> errado onde o sinal importa. **C eu desaconselho** — deixar o e2e para o fim significa descobrir a
> colisão de CSP depois de quatro unidades construídas sobre ela.

[Answer]: A

---

## Question 5 — Ordem de execução dentro de U5

U5 contém 8 itens: cinco correções pequenas e independentes (1.1 a 1.5, sendo 1.2 a 1.5 sem
dependência nenhuma) e três de fundação (1.6 tokens, 1.7 tipografia, 1.8 componente `Money`).

A) **Correções de acessibilidade primeiro (1.1 a 1.5), depois a fundação (1.6 a 1.8)** ✅ **(Recomendado)**

B) Fundação primeiro, correções depois

C) Ordem estrita do grafo de dependências, sem preferência

X) Other (please describe after [Answer]: tag below)

> **Recomendo A** por um motivo de risco, não de gosto: 1.2, 1.3, 1.4 e 1.5 não dependem de nada e
> corrigem quatro falhas WCAG, duas delas nível A. Fazê-las primeiro significa que, se qualquer coisa
> der errado adiante — inclusive a colisão de CSP do item 1.7 — essas correções já estão entregues e
> não voltam para a fila.
>
> B concentra o item mais arriscado do ciclo (1.7, a fonte) logo no início, antes de qualquer ganho
> consolidado. C não decide nada.

[Answer]: A

---

# Parte B — Checklist de execução (Parte 2)

Executado somente após aprovação deste plano.

## B.1 — Preparação

- [ ] Confirmar as decisões das Questões 1 a 5
- [ ] Carregar o grafo de dependências da seção D da auditoria
- [ ] Carregar o mapa de histórias de `stories-ui-ux.md`
- [ ] Verificar que os 28 itens do plano estão alocados a exatamente uma unidade

## B.2 — Definição das unidades

- [ ] Gerar `aidlc-docs/inception/application-design/unit-of-work-ui-ux.md`
- [ ] Para cada unidade: nome, responsabilidade, itens do plano, arquivos afetados, esforço
- [ ] Registrar o critério de conclusão de cada unidade, incluindo o portão de verificação em tela
- [ ] Registrar a estratégia de organização de código — **brownfield: seguir a estrutura existente**, sem criar diretório novo fora de `src/components/ui/`

## B.3 — Dependências

- [ ] Gerar `aidlc-docs/inception/application-design/unit-of-work-dependency-ui-ux.md`
- [ ] Matriz de dependência entre U5, U6, U7 e U8
- [ ] Registrar o contrato compartilhado entre unidades: tokens de `@theme` e API de props dos primitivos
- [ ] Verificar ausência de dependência circular
- [ ] Registrar o que **não** é dependência: nenhuma unidade depende de `lib/domain`, `lib/actions`, `lib/db` ou `prisma/`

## B.4 — Mapa de histórias

- [ ] Gerar `aidlc-docs/inception/application-design/unit-of-work-story-map-ui-ux.md`
- [ ] Mapear as 11 histórias às unidades
- [ ] Declarar explicitamente que **US-UI-05 atravessa U5 e U7**, com o motivo
- [ ] Declarar explicitamente que **U8 não tem história**, com o motivo
- [ ] Mapear os 33 RF-UI e 24 RNF-UI às unidades
- [ ] Mapear os 13 critérios anti-IA às unidades onde são verificados

## B.5 — Validação

- [ ] Verificar que toda história do escopo aprovado está em ao menos uma unidade
- [ ] Verificar que todo item do plano de 28 está em exatamente uma unidade
- [ ] Verificar que a ordem das unidades respeita o grafo de dependências
- [ ] Verificar que nenhuma unidade termina em estado visualmente incoerente para a conferência em tela
- [ ] Validar conteúdo conforme `common/content-validation.md` antes de escrever

## B.6 — Encerramento

- [ ] Marcar cada item deste checklist como `[x]` na mesma interação em que for concluído
- [ ] Atualizar `aidlc-state.md`
- [ ] Registrar em `audit.md`
- [ ] Apresentar mensagem de conclusão e aguardar aprovação explícita

---

## Nota sobre nomenclatura

Arquivos deste ciclo usam sufixo `-ui-ux` para não sobrescrever os artefatos do ciclo 1, conforme a
convenção registrada em `aidlc-state.md`.
