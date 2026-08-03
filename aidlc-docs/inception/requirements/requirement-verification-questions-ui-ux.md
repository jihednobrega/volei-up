# Requirements Verification Questions — Ciclo UI/UX

**Estágio**: INCEPTION — Requirements Analysis (ciclo de redesign de UI/UX)
**Gerado em**: 2026-08-03T20:35:00Z
**Base**: `aidlc-docs/inception/ui-ux-audit/audit-report.md`

Responda cada questão preenchendo a letra após a tag `[Answer]:`. Se nenhuma opção servir, escolha a última (Other) e descreva.

As nove questões abaixo cobrem **apenas o que não pode ser decidido a partir do código ou da auditoria**. Tudo o mais já está determinado pelo relatório.

---

## Question 1

A pendência **I-05** (fonte institucional), declarada em `globals.css:77`, está aberta desde o início do projeto. Hoje o produto usa pilha de sistema, o que faz o administrativo (Windows/Segoe UI) e o dono (iPhone/SF) verem dois produtos tipograficamente diferentes. O item 1.7 do plano propõe encerrá-la.

Como proceder?

A) Adotar **Archivo + Archivo Expanded** via `next/font` (self-hosted, ~55KB, sem requisição externa), conforme a seção C.2 do relatório

B) Manter a pilha de sistema e aplicar **somente a escala tipográfica** (`--text-*`, `--font-weight-*`). A hierarquia melhora, a identidade tipográfica continua pendente

C) Adotar outra fonte, a ser definida com o cliente antes da execução

D) Adiar: executar todos os 27 itens restantes e deixar o 1.7 para depois

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 2

A paleta marinho + coral foi definida pelo cliente e a auditoria confirmou que é uma identidade real, bem executada. A seção C.1 propõe **não mexer nela**, mas introduzir uma rampa de neutros própria (`--color-neutral-*`) e uma superfície recuada (`--color-surface-sunken: #f7f8fa`) como fundo do app — hoje todo cinza é marinho diluído, e o fundo branco sob card branco é a causa principal do achatamento.

Isso altera a aparência geral do produto (fundo deixa de ser branco puro), ainda que não toque nas cores de marca.

A) Autorizo a rampa neutra e a superfície recuada — decisão técnica dentro da identidade aprovada

B) Aplicar **somente as correções de contraste** obrigatórias (item 1.1), mantendo os neutros derivados da marca e o fundo branco

C) Levar a proposta ao cliente antes de executar

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 3

O produto não tem **um único breakpoint** em todo o `src`. Os itens 3.3 e 3.4 introduzem o breakpoint `md` para dar à lista um modo de linha densa no desktop (~4.000px de rolagem viram ~1.900px em `/students`) e para separar as larguras em dois arquétipos (Tarefa 40rem / Mesa 78rem). São os dois itens de esforço **G** do plano.

O mobile permanece exatamente como está nos dois casos.

A) Executar ambos — larguras e densidade de lista

B) Somente **3.4** (arquétipos de largura), mantendo o cartão empilhado em todas as telas

C) Somente **3.3** (densidade de lista), mantendo `max-w-3xl` único

D) Nenhum dos dois — manter a estratégia mobile-first pura, sem breakpoint

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 4

O item **3.6** não é mudança visual: hoje, operações bem-sucedidas fecham o modal e chamam `router.refresh()` em silêncio. No fluxo de pagamento (`PaymentLauncher.tsx:151`), o dono é redirecionado para `/` **sem nenhuma confirmação de que o lançamento gravou**. A proposta é adicionar confirmação efêmera com `role="status"`.

Isso muda comportamento funcional e afeta 6 fluxos.

A) Adicionar em todos os 6 fluxos listados

B) Adicionar somente no fluxo de pagamento — o mais crítico e o único com redirecionamento

C) Não adicionar — o `router.refresh()` já mostra o estado novo e isso basta

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 5

`lucide-react@0.469.0` está em `package.json:41` com **zero importações** em `src/`. É dependência morta. O item 4.3 pede uma decisão.

A) Introduzir um conjunto **fechado de 8 ícones**, só para estado (pago/em aberto/pendente/estornado) e método de pagamento, sempre com texto ao lado — nunca decorativos

B) Remover a dependência e manter o produto sem ícones, como está hoje

C) Manter instalado sem uso, para decidir depois

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 6

O plano tem 28 itens em 4 fases. Qual escopo de execução autorizar neste ciclo?

A) **Todas as 4 fases** — Fundação, Kit, Telas, Refinamento

B) **Fases 1 e 2** (Fundação + Kit de componentes) — estabelece o sistema e elimina as ~70 duplicações; as telas herdam a melhoria

C) Somente a **sequência mínima** recomendada: 1.1 → 1.2 → 1.3 → 1.4 → 1.5 → 3.2 → 3.1 (as 5 falhas WCAG + os 2 estados ausentes)

D) Fase a fase, com um gate de aprovação seu ao fim de cada uma, decidindo a seguinte na hora

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 7

Há **582 testes unitários** e **3 testes e2e** verdes hoje. A Fase 2 substitui markup em ~70 pontos; testes que dependem de classe CSS ou estrutura de DOM podem quebrar legitimamente. Os `data-testid` obrigatórios protegem a maior parte, mas não tudo.

Como tratar?

A) Posso ajustar os testes afetados, mantendo intacta a asserção de comportamento e listando cada ajuste no relatório da fase

B) Não alterar teste algum — se um teste quebrar, o código muda até ele passar

C) Posso ajustar, mas cada alteração de teste precisa da sua aprovação individual antes de ser aplicada

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Question 8

A auditoria foi **estática** — o agente leu código, não viu a aplicação renderizada. Afirmações sobre salto de layout, altura de linha e a deformação do checkbox (20×44px) derivam da cascata do Tailwind v4 e merecem confirmação em tela.

Como verificar o trabalho?

A) Subir a aplicação e conferir visualmente ao fim de **cada fase**, antes do gate de aprovação

B) Confiar na verificação estática (typecheck + 582 testes + lint) durante a execução e conferir em tela **somente ao final**

C) Confiar na verificação estática integralmente — sem conferência visual

X) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Question 9

A configuração de extensões registrada em `aidlc-state.md` foi decidida no ciclo original: `security/baseline` **Yes** (full), `testing/property-based` **Yes** (parcial — PBT-02, 03, 07, 08, 09), `resiliency/baseline` **No**.

Para este ciclo de UI/UX, a maior parte das regras de segurança e de teste baseado em propriedades tende a ser **N/A** (não há lógica de domínio nova, não há superfície de dados nova).

A) Manter a configuração atual sem alteração — regras aplicáveis continuam bloqueantes, as demais marcadas N/A com justificativa

B) Revisar a configuração para este ciclo — apresente as perguntas de opt-in das três extensões novamente

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

## Nota sobre nomenclatura de arquivo

Este arquivo usa o sufixo `-ui-ux` em vez do nome canônico `requirement-verification-questions.md` porque o arquivo canônico já contém as perguntas do ciclo original (2026-07-31) e sobrescrevê-lo destruiria esse artefato. O mesmo vale para `requirements-ui-ux-redesign.md`, que será gerado após estas respostas, em vez de sobrescrever `requirements.md`.
