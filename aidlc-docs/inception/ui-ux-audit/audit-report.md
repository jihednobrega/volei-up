# Auditoria de UI/UX — Vôlei UP

**Data**: 2026-08-03
**Executor**: agente `ui-ux-designer` (read-only)
**Escopo aprovado**: auditoria completa + redesign do sistema
**Cobertura real**: `globals.css`, os 7 primitivos de `src/components/ui/`, os 21 componentes não-teste de `src/components/app/`, os layouts e as 14 rotas

## Veredito em uma frase

Este **não** é um projeto de layout gerado por IA. Os tokens de marca existem e são intencionais, o contraste foi calculado à mão, as decisões de produto estão documentadas no próprio código e o filtro anti-IA sai praticamente limpo. O que falta é a camada seguinte: a `@theme` cobre cor mas **não cobre tipografia, raio, sombra, elevação nem breakpoint**, e por isso 100% da escala visual do produto ainda é a default do Tailwind. Somado a **zero breakpoints em todo o `src`** e à ausência de componentes para os 5 padrões mais repetidos (card, badge, select, callout, alerta), o resultado é uma aplicação correta e achatada — um único plano visual, uma única largura, um único ritmo, em uma ferramenta de uso diário e densa em dados.

---

# A. Diagnóstico por eixo

## 1. Sistema de design / tokens

**O que existe e está certo.** `src/app/globals.css:23-86` usa `@theme` do Tailwind v4 corretamente. As rampas `brand-50..900` e `accent-50..900` são coerentes, os pares semânticos `--color-primary`/`--color-on-primary` e `--color-accent`/`--color-on-accent` (globals.css:49-53) são um bom mecanismo de defesa: forçam a dupla fundo+texto e tornam difícil o erro de branco sobre coral. `--spacing-touch: 2.75rem` (globals.css:85) gera `min-h-touch` e é usado em 16 lugares. Isso está acima da média.

**O buraco.** O `@theme` define **cor, uma fonte e um spacing**. Não define nenhum de:

| namespace v4 | definido? | consequência |
|---|---|---|
| `--text-*` | ❌ | escala tipográfica = default Tailwind |
| `--font-weight-*` | ❌ | só `medium`/`semibold` usados, sem semântica |
| `--leading-*` | ❌ | line-height default em tabela de dados |
| `--radius-*` | ❌ | `rounded-lg`/`rounded-xl` escolhidos ad hoc |
| `--shadow-*` | ❌ | **zero sombras no projeto inteiro** |
| `--breakpoint-*` | ❌ | irrelevante — nenhum breakpoint é usado |
| `--tracking-*` | ❌ | sem ajuste ótico em título |

Consequência prática verificável: o raio é escolhido por componente sem regra. `Button.tsx:47` usa `rounded-lg`; `EmptyState.tsx:30`, `Modal.tsx:46`, `DueTodayList.tsx:98`, `TeacherPanel.tsx:49` usam `rounded-xl`; o badge de "inativo" em `StudentManagement.tsx:179` usa `rounded` (4px). Três raios, nenhum critério declarado. São 59 ocorrências de `rounded*` em 27 arquivos.

**Elevação inexistente.** Grep por `shadow` em `src/`: **nenhuma ocorrência**. Cards, modal e header sticky são todos delimitados pela mesma borda de 1px. O modal (`Modal.tsx:46`) tem exatamente o mesmo tratamento visual de um item de lista (`DueTodayList.tsx:98`): `rounded-xl border border-border bg-surface`. A única diferença é o `backdrop:bg-brand-900/50`. Não há hierarquia de plano.

**Fonte pendente e assumida.** `globals.css:76-82` declara explicitamente "Fonte institucional ainda não definida (pendência I-05)" e usa pilha de sistema. Isso é honesto, mas significa que a identidade tipográfica do produto **ainda não existe** — e a pilha atual renderiza Segoe UI no Windows do administrativo e SF no iPhone do dono: dois produtos visualmente diferentes.

## 2. Tipografia

**Escala real em uso** (levantada por grep, não por suposição):

| classe | onde | uso |
|---|---|---|
| `text-2xl` (24px) | `login/page.tsx:18`, `change-password/page.tsx:21`, `error.tsx:40` | só telas fora do app |
| `text-xl` (20px) | h1 de todas as telas internas (`StudentManagement.tsx:107`, `ReportsView.tsx:59`, `ClassDetailView.tsx:104`, …) | título de tela |
| `text-lg` (18px) | h2 de seção **e** nome de item de lista | ambíguo |
| `text-base` (16px) | inputs, corpo | corpo |
| `text-sm` (14px) | tudo secundário | secundário |
| `text-xs` (12px) | só os badges | badge |

**Problema 1 — hierarquia colapsada.** h1 (20px) para h2 (18px) é razão **1,11**. Numa tela como `ReportsView.tsx`, com um h1 e cinco h2, a diferença entre "onde estou" e "seção 3 de 5" é de 2 pixels. Em `OwnerPanel.tsx:30` o h2 "Vencimentos de hoje" (`text-lg font-semibold`) e o nome do aluno em `DueTodayList.tsx:103` (`text-lg font-medium`) diferem apenas em peso, no mesmo tamanho — o rótulo da seção compete com o dado.

**Problema 2 — o dado mais importante não tem tratamento tipográfico.** Este é um sistema financeiro. Em `DueTodayList.tsx:108` o valor da mensalidade é `font-medium tabular-nums text-on-surface` — **mesmo tamanho do corpo, um degrau de peso**. Em `ReportsView.tsx:96` o resultado do mês, que é a resposta da tela inteira, é `font-semibold tabular-nums`, ainda a 16px. O número que decide se o mês fechou positivo tem o mesmo peso visual que "Comparação".

**Problema 3 — `tabular-nums` aplicado pela metade.** Presente: `DueTodayList.tsx:108`, `ReportsView.tsx:92,128,179,265,289,292,293,302`, `classes/[id]/[weekday]/page.tsx:122`. **Ausente exatamente onde há colunas de valores a comparar:**

- `ExpenseManagement.tsx:118,125,143` — receita, gasto e resultado do mês, um sob o outro, sem alinhamento de dígitos
- `ExpenseManagement.tsx:177` — coluna de valores da lista de despesas
- `ClassDetailView.tsx:166` — a tabela de preços da turma, que é literalmente uma coluna de valores empilhados
- `StudentProfile.tsx:309` — valor do pagamento no histórico
- `StudentProfile.tsx:277` — "Faltam R$ X" na situação por mês
- `ClassDetailView.tsx:226` — valor em vigor da matrícula

Seis lugares. Todos com números empilhados verticalmente. A ausência é visível a olho nu na tela de despesas.

**Problema 4 — `text-xs` (12px).** Usado só no badge de status (`StudentManagement.tsx:179`, `StudentProfile.tsx:94,111`, `ClassManagement.tsx:107`, `UserManagement.tsx:110`, `BranchManagement.tsx:96`). 12px carregando a informação "este registro está inativo" — que muda o significado de toda a linha — lido sob sol na quadra. É o menor texto do sistema aplicado a um dos avisos mais consequentes.

**Problema 5 — sem `line-height` nem `letter-spacing` declarados.** `text-lg` traz `line-height: 1.75rem` (razão 1,55) — folgado demais para nome de aluno em item de lista denso. `text-xl` traz 1,4 sem `tracking` negativo, o que deixa títulos frouxos.

## 3. Cor e semântica

**Isto está bem feito e merece ser dito.** A paleta **não** é o cinza default do Tailwind. Marinho `#102544` + coral `#FD6B5E` é uma identidade real, o comentário de `globals.css:10-20` documenta o cálculo de contraste e a regra "botão coral leva texto marinho, nunca branco" está fixada em código em `Button.tsx:28` e replicada no fallback inline de `global-error.tsx:56-57`. A decisão de `globals.css:63-64` — reservar coral para marca e usar vermelho próprio (`#b3261e`) para erro, para que "destaque" e "algo deu errado" não se confundam — é raciocínio de designer sênior, não de gerador.

O estado **pendente** (`--color-warning: #8a5000`, globals.css:70-74) tem justificativa de contexto ("o âmbar claro habitual reprova em contraste e some sob o sol da quadra"). Verificado: 6,50:1 sobre branco. Confere.

**Contrastes verificados (cálculo WCAG 2.x):**

| par | medido | AA |
|---|---|---|
| `on-surface` #0b1a31 / branco | ~17,3:1 | ✅ |
| `danger` #b3261e / branco | 6,54:1 | ✅ |
| `success` #1b5e20 / branco | 7,87:1 | ✅ |
| `warning` #8a5000 / branco | 6,50:1 | ✅ |
| `accent-500` (anel de foco) / branco | 3,68:1 | ✅ (≥3:1 não-textual) |
| `accent-500` (foco) / `brand-700` (botão primário) | 4,18:1 | ✅ |
| `brand-400` #4a6a9e / branco (`error.tsx:56`) | 5,46:1 | ✅ |

**Três reprovações reais:**

**3.1 — `placeholder:text-brand-300` = 3,08:1.** Reprova o mínimo de 4,5:1 para texto. Ocorre em `Field.tsx:48`, `AmountField.tsx:115`, `StudentManagement.tsx:129`, `PaymentLauncher.tsx:186`. Agravante: em `AmountField.tsx:110` o placeholder é `"0,00"` num campo monetário, e em `StudentManagement.tsx:130` é `"Comece a digitar"` — instrução, não decoração.

**3.2 — `border-border-strong` (#aabcd9) = 1,93:1 contra a superfície branca.** Esta é a borda de **todos** os campos de formulário (`Field.tsx:49`, `AmountField.tsx:116`, `WeekdayPicker.tsx:92`, `BranchSelector.tsx:57`, e os 5 selects manuais). WCAG 2.2 SC 1.4.11 (Non-text Contrast, AA) exige 3:1 para o indicador visual do limite de um controle de formulário quando a borda é o único indicador — e aqui é. Falha objetiva.

**3.3 — `border-border` (#d5deed) = 1,35:1.** É a borda de todos os cards e do modal. Não é violação formal de SC 1.4.11 (delimitação decorativa), mas na prática, com fundo `bg-surface` branco e card `bg-surface` branco (`layout.tsx:30` + `DueTodayList.tsx:98`), o cartão só se distingue do fundo por 1,35:1. **A tela é branca sobre branca.** É a causa principal da sensação de achatamento.

**Coerência semântica — uma inconsistência.** `SignInForm.tsx:74` e `ChangePasswordForm.tsx:99` renderizam erro como `rounded-lg bg-accent-50 px-3 py-2 text-sm font-medium text-danger` — fundo **coral claro** (marca) para mensagem de **erro** (vermelho), contrariando a regra declarada em `globals.css:63-64`. Nos outros ~25 lugares o erro é texto vermelho sem fundo. Duas linguagens de erro no mesmo produto.

**Estado `disabled`.** `Button.tsx:49` usa `disabled:opacity-50`. Sobre `bg-primary`, o texto branco a 50% cai para ~3,9:1. WCAG isenta controles desabilitados, mas o botão de submissão fica desabilitado durante **toda** a operação (`isPending`) em 20+ formulários — ou seja, é um estado frequente, não excepcional, e fica ilegível justamente quando o usuário está esperando.

## 4. Layout e densidade

**4.1 — Zero breakpoints.** Grep por `\b(sm|md|lg|xl|2xl):` em todo `src/` (excluindo testes): **nenhuma ocorrência**. Não há uma única regra responsiva no produto. O layout de celular é servido literalmente para o monitor do administrativo.

**4.2 — `max-w-3xl` como único recurso de largura.** `(app)/layout.tsx:34` fixa `mx-auto w-full max-w-3xl flex-1 px-4 py-6 pb-24` para **todas** as 12 rotas internas. Em 1440px, 672px de conteúdo e ~770px de espaço morto. Isto vale para `/reports` (5 seções), `/expenses` (resumo + lista) e `/students` (lista de dezenas). O `AppHeader.tsx:34` repete o mesmo `max-w-3xl` — é o `max-w-7xl mx-auto` do checklist anti-IA, só que mais estreito.

**4.3 — `pb-24` incondicional.** `(app)/layout.tsx:34`. 96px de padding inferior fixo em toda rota, justificado no comentário pelo alcance do polegar (NFR-46). A justificativa é boa **para celular**; no desktop é apenas rolagem morta.

**4.4 — Custo de densidade das listas.** Nenhuma tela usa tabela. Cada item de lista é um cartão empilhado com ~92-110px de altura:

- `StudentManagement.tsx:166` — card `p-4` com nome + idade + fileira de até 3 botões `min-h-touch` (44px) empilhados abaixo
- `UserManagement.tsx:103` — nome + email + papel + 2 botões
- `ExpenseManagement.tsx:167` — descrição + categoria/data + valor + 2 botões
- `ClassDetailView.tsx:215` — nome + dias + valor + aviso + 3 botões (~150px)

Com 40 alunos, `/students` tem ~4.000px de rolagem para uma informação que caberia em 40 linhas de 40px. Para celular é a decisão certa. Para o administrativo que trabalha o dia inteiro nisso, é o custo diário. Não há caminho alternativo porque não há breakpoint.

**4.5 — Espaçamento vertical sem regra.** O gap do container-raiz de cada tela varia sem critério visível: `gap-6` em `OwnerPanel.tsx:28`, `ClassDetailView.tsx:98`, `ReportsView.tsx:57`, `StudentProfile.tsx:86`; `gap-5` em `StudentManagement.tsx:105`, `ClassManagement.tsx:72`, `UserManagement.tsx:79`, `BranchManagement.tsx:63`, `ExpenseManagement.tsx:88`, `BillingMessageForm.tsx:77`; `gap-4` em `PaymentLauncher.tsx:171,226`; `gap-3` em `TeacherPanel.tsx:27`. Quatro ritmos verticais para o mesmo nível hierárquico.

**4.6 — `overflow-x: hidden` no `body`** (`globals.css:102`). Resolve o sintoma, esconde a causa: qualquer estouro horizontal futuro fica invisível em desenvolvimento em vez de aparecer como barra de rolagem. Também impede `position: sticky` horizontal, se um dia houver tabela com coluna fixa.

**Um ponto muito bom:** `OwnerPanel.tsx:5-19` documenta que a ordem da tela é por **frequência de mudança**, não por importância percebida, e explicitamente rejeita colocar o resumo do mês no topo "numa tela pensada para impressionar". Isso é priorização correta e rara.

## 5. Consistência de componentes — quantificação da divergência

O kit `ui/` é usado de fato: `Button` aparece em 14 arquivos, `Modal` em 8, `Field` em 8, `EmptyState` em 9, `ActionForm` em 10. A adoção é boa. O problema é o que **não existe** no kit e por isso é reimplementado.

**a) `Card` — não existe. 13 reimplementações.**
O bloco `rounded-xl border border-border p-4` (ou `px-4 py-3`) aparece em: `DueTodayList.tsx:98`, `StudentManagement.tsx:166`, `ClassDetailView.tsx:215`, `ClassManagement.tsx:96`, `UserManagement.tsx:103`, `ExpenseManagement.tsx:103,167`, `BranchManagement.tsx:90`, `ReportsView.tsx:69`, `TeacherPanel.tsx:49`, `PaymentLauncher.tsx:204`, `StudentForm.tsx:96`, `classes/[id]/[weekday]/page.tsx:119`. Variantes divergentes de raio no mesmo papel: `ReportsView.tsx:119,154,201,287` e `StudentProfile.tsx:122,296` usam `rounded-lg` para o mesmo tipo de linha que os outros fazem com `rounded-xl`.

**b) `Badge` de status — não existe. 6 reimplementações idênticas.**
`ml-2 rounded bg-surface-muted px-2 py-0.5 text-xs text-on-surface-muted` em `StudentManagement.tsx:179`, `StudentProfile.tsx:94,111`, `ClassManagement.tsx:107`, `UserManagement.tsx:110`, `BranchManagement.tsx:96`. Nenhuma carrega o estado semanticamente (só a palavra "inativo" em 12px cinza).

**c) `SelectField` — não existe. 5 reimplementações do mesmo bloco label+select.**
`ClassManagement.tsx:192-214`, `EnrollmentModal.tsx:198-224`, `ExpenseManagement.tsx:419-439`, `PaymentLauncher.tsx:252-277` e `PaymentLauncher.tsx:326-345`. A string de classes é copiada literalmente 5 vezes:

```
min-h-touch w-full rounded-lg border border-border-strong bg-surface px-3 text-base text-on-surface
```

Nenhum desses selects tem tratamento de erro, `aria-invalid` ou `aria-describedby` — recursos que o `Field.tsx:44-45` implementa. **Metade dos campos do sistema não tem a acessibilidade que o kit já resolveu.**

**d) `SearchField` — não existe. 2 reimplementações.** `StudentManagement.tsx:122-131`, `PaymentLauncher.tsx:178-188`.

**e) `TextareaField` — não existe. 1 reimplementação.** `BillingMessageForm.tsx:94-106` — e é o único input do sistema **sem** `min-h-touch`, com `rounded-lg border border-border-strong` copiado à mão.

**f) `LinkButton` — não existe. 5 reimplementações de botão em `<a>`/`<Link>`.**
`OwnerPanel.tsx:49` (CTA principal do dono, coral, todo escrito à mão), `OwnerPanel.tsx:67`, `ClassDetailView.tsx:125`, `DueTodayList.tsx:201` (o "Abrir WhatsApp", ao lado de um `<Button>` real — dois componentes diferentes lado a lado no mesmo par de ações), `TeacherPanel.tsx:49`. Mais `error.tsx:46` que reimplementa o botão inteiro apesar de ser `'use client'` e poder importar `Button`.

**g) `Callout` / nota informativa — não existe. 7 reimplementações.**
`rounded-lg bg-surface-muted px-3 py-2 text-sm` em `AmountField.tsx:152`, `ClassDetailView.tsx:174`, `BranchManagement.tsx:78`, `ChangePasswordForm.tsx:58`, `StudentProfile.tsx:336`, `DueTodayList.tsx:174`, `BillingMessageForm.tsx:123`. Nenhum diferencia informação de aviso de sucesso — todos são cinza-azulado.

**h) `FormError` / `Alert` — não existe. ~27 reimplementações, em 2 variantes divergentes.**
`role="alert" className="text-sm font-medium text-danger"` aparece em `ClassDetailView` (4×), `ExpenseManagement` (4×), `UserManagement` (3×), `BranchManagement` (3×), `StudentManagement` (2×), `ClassManagement` (2×), `StudentProfile` (2×), e 1× em cada um de `DueTodayList`, `PaymentLauncher`, `StudentForm`, `EnrollmentModal`, `BillingMessageForm`. A variante com fundo coral está em `SignInForm.tsx:74` e `ChangePasswordForm.tsx:99`.

**i) `PageHeader` — não existe. 9 reimplementações em 2 formatos.**
Formato "título + ação": `flex items-center justify-between gap-3` + h1 `text-xl font-semibold` + `<Button variant="accent">` em `StudentManagement.tsx:106`, `ClassManagement.tsx:73`, `UserManagement.tsx:80`, `BranchManagement.tsx:64`, `ExpenseManagement.tsx:89`.
Formato "voltar + título": `<header className="flex flex-col gap-1">` + Link sublinhado `text-sm text-on-surface-muted underline` em `ClassDetailView.tsx:99`, `StudentProfile.tsx:87`, `BillingMessageForm.tsx:78`, `classes/[id]/[weekday]/page.tsx:80`.

**Resumo:** ~70 reimplementações de 9 padrões que deveriam ser componentes. O kit tem 7 componentes e cobre a parte fácil; a parte repetida ficou de fora.

**Um detalhe que merece elogio:** a obrigatoriedade de `data-testid` na assinatura de todos os componentes de `ui/` (`Button.tsx:22`, `Field.tsx:22`, `Modal.tsx:20`, `EmptyState.tsx:18`) é uma regra de código bem imposta pelo type-checker. Manter em qualquer componente novo.

## 6. Estados

| estado | situação | evidência |
|---|---|---|
| **empty** | ✅ excelente | `EmptyState` usado em 9 telas, com copy de negócio ("Nenhum vencimento hoje", "Ninguém devendo"), nunca "lista vazia". `DueTodayList.tsx:78`, `ReportsView.tsx:146` |
| **pending/submitting** | ✅ consistente | `isPending` + rótulo "Salvando…"/"Entrando…"/"Preparando…" em todos os submits |
| **error de formulário** | ⚠️ inconsistente | ver 5.h — 2 variantes visuais, sem componente |
| **erro de campo** | ⚠️ parcial | `Field.tsx:44-45,61` resolve com `aria-invalid`+`aria-describedby`+`role="alert"`. Os **5 selects manuais e o textarea não têm nada disso** |
| **loading de rota** | ❌ **ausente** | **Nenhum `loading.tsx` em nenhuma rota.** Todas as 12 páginas são `force-dynamic` com consultas ao banco. `/students/page.tsx:35-37` faz `findClassById` para **cada** turma. Ao tocar em "Alunos", a tela fica congelada sem nenhum sinal até o servidor responder |
| **404** | ❌ **ausente** | **Nenhum `not-found.tsx`.** `notFound()` é chamado em `classes/[id]/page.tsx:33`, `students/[id]/page.tsx:32` e `classes/[id]/[weekday]/page.tsx:50,61,65` → cai no 404 default do Next, **em inglês**, sem header, sem caminho de volta. Num sistema pt-BR com `lang="pt-BR"` justificado em `layout.tsx:7-8`, é uma quebra de contexto |
| **hover** | ⚠️ irregular | `Button` accent usa `hover:bg-accent-300` (**clareia**, `Button.tsx:28`); `error.tsx:49` usa `hover:bg-accent-500` (**escurece**) no botão equivalente. Convenção invertida entre si |
| **focus** | ⚠️ ver eixo 7 | `:focus-visible` global existe (`globals.css:107-110`) mas falha no `WeekdayPicker` |
| **disabled** | ⚠️ | `opacity-50` genérico, ver eixo 3 |
| **sucesso** | ⚠️ raro | só `BillingMessageForm.tsx:137` e `ChangePasswordForm.tsx:48`. As demais operações fecham o modal e dão `router.refresh()` sem confirmação — o dono lança um pagamento e é levado para `/` (`PaymentLauncher.tsx:151`) sem nenhuma confirmação de que gravou |
| **optimistic / skeleton** | ❌ ausente | nenhum |

O buraco de `loading.tsx` e `not-found.tsx` é o achado mais barato de corrigir com maior retorno percebido.

## 7. Acessibilidade (WCAG 2.2 AA)

### O que está certo

- `lang="pt-BR"` (`layout.tsx:29`) com justificativa correta
- `maximumScale: 5` (`layout.tsx:23`) — zoom **não** bloqueado, com comentário explicando por quê. Raro e correto
- `:focus-visible` global com outline de 3px e offset (`globals.css:107-110`), explicitamente protegido por comentário
- `min-height: 2.75rem` global para botões e campos (`globals.css:112-124`)
- `<dialog>` nativo em `Modal.tsx:38` — prisão de foco e Escape sem implementação própria. Decisão certa, e o comentário em `Modal.tsx:6-13` explica por quê
- Erros associados programaticamente em `Field.tsx:30-33,44-45`
- `aria-live="polite"` no `WeekdayPicker.tsx:117` e no preview do `AmountField.tsx:125`
- `aria-current="page"` na navegação (`RoleNavigation.tsx:49`)
- Seções com `aria-labelledby` em `OwnerPanel.tsx:29,37` e `ReportsView.tsx:64,103,138,191,219`
- Hierarquia de headings correta: `page.tsx:34` usa `<h1 className="sr-only">Início</h1>` e os painéis usam h2. Nenhum salto de nível encontrado
- `prefers-reduced-motion` respeitado globalmente (`globals.css:127-134`)
- `<ol>` numerada na lista de chamada (`classes/[id]/[weekday]/page.tsx:115`) para o leitor anunciar a contagem

### Falhas

**7.1 — Foco invisível no `WeekdayPicker` (SC 2.4.7, A — bloqueante).**
`WeekdayPicker.tsx:106` põe o `<input type="checkbox">` como `sr-only`. O `:focus-visible` global de `globals.css:107` aplica o outline **no input de 1px escondido**, não no `<label>` visível de 44px. Ao navegar por teclado, o usuário não vê onde está. Correção: `has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent-500 has-[:focus-visible]:outline-offset-2` no `<label>` da linha 87.

**7.2 — Contraste de borda de campo 1,93:1 (SC 1.4.11, AA).** Ver 3.2. Afeta todos os inputs e selects do sistema.

**7.3 — Placeholder 3,08:1 (SC 1.4.3, AA).** Ver 3.1.

**7.4 — Foco obscurecido pelo header sticky (SC 2.4.11, AA — novo na 2.2).**
`AppHeader.tsx:31` é `sticky top-0 z-10` com ~92px de altura (duas linhas). Não há `scroll-margin-top` em nenhum lugar do CSS. Ao tabular por uma lista longa em `/students`, o elemento focado que entra por cima é coberto pelo header. Correção: `scroll-margin-top: 6rem` em `:focus-visible` no `globals.css`.

**7.5 — Ausência de skip link (SC 2.4.1, nível A).**
`(app)/layout.tsx:22-36` não tem link para pular a navegação. O `AppHeader` tem até 6 links de nav + seletor + sair antes do conteúdo, repetidos em toda página.

**7.6 — Ordem de foco ilógica no header.**
`AppHeader.tsx:38-43` coloca `BranchSelector` e `SignOutButton` no DOM **antes** da `RoleNavigation` (linha 47). O usuário de teclado encontra "Sair" antes de qualquer link de navegação, em toda página. É o alvo mais destrutivo na primeira parada de tab.

**7.7 — Checkbox deformado por regra global.**
`globals.css:120-124` aplica `min-height: 2.75rem` a **todo** `input`, incluindo `type="checkbox"`. Em `StudentManagement.tsx:138` e `UserManagement.tsx:193` o checkbox declara `className="size-5"` (20×20px), mas o `min-height` global vence: o resultado renderizado é **20px de largura × 44px de altura**. Não é só estético — é um alvo de toque distorcido. A regra precisa de `:not([type='checkbox']):not([type='radio'])`.

**7.8 — Campos sem tratamento de erro acessível.**
Os 5 selects manuais (lista em 5.c), os 2 inputs de busca e o textarea não têm `aria-invalid`/`aria-describedby`. Se a validação do servidor rejeitar `categoryId` em `ExpenseManagement.tsx:423`, o erro aparece como parágrafo solto no fim do formulário, sem vínculo com o campo.

**7.9 — Botão de fechar do modal usa glifo textual.**
`Modal.tsx:63` renderiza `×` (U+00D7) como conteúdo. Tem `aria-label="Fechar"` (linha 58), então o leitor de tela está atendido. O problema é ótico: o `×` do sistema não é centrado verticalmente de forma confiável entre Segoe UI, SF e Roboto. Deve ser um SVG.

**7.10 — `aria-describedby` fixo no `AmountField`.**
`AmountField.tsx:111` aponta sempre para `${id}-preview`, mesmo quando o preview diz apenas "Informe o valor da mensalidade." (linha 133). O `hint` e o `suggestion` (linhas 139-143) e o aviso de vigência (150-158) **não** são referenciados — o leitor de tela não os associa ao campo.

**7.11 — SC 3.3.7 (Redundant Entry) e 3.3.8 (Accessible Authentication):** conformes. Não há fluxo multi-etapa que peça o mesmo dado duas vezes, e não há CAPTCHA. `autoComplete="username"` / `current-password` / `new-password` presentes (`SignInForm.tsx:52,66`, `ChangePasswordForm.tsx:69,79,89`).

**7.12 — SC 2.5.7 (Dragging Movements):** conforme. Não há nenhuma interação de arrastar no sistema.

## 8. Refinamento / craft

**Movimento.** Só existe `transition-colors` em 4 lugares: `Button.tsx:48`, `RoleNavigation.tsx:51`, `WeekdayPicker.tsx:90`, `error.tsx:49`. Nenhuma duração declarada (default 150ms), nenhuma curva, nenhum `animate-*`. Isso é **melhor** do que animar tudo, mas há três momentos que pedem movimento e não têm nenhum:

1. Abertura do `Modal` — `<dialog>` aparece instantaneamente, sem fade do backdrop. É o corte visual mais brusco do produto, e acontece dezenas de vezes por dia.
2. Aparecimento do bloco do responsável em `StudentForm.tsx:94` — o formulário salta ~280px de altura sem transição quando a data de nascimento indica menor de 18.
3. Aparecimento dos campos após escolher a turma em `EnrollmentModal.tsx:226` — mesmo salto.

**Alinhamento ótico.** `AmountField.tsx:89-120` põe o `R$` como `<span>` **fora** do input, num `flex gap-2`. O resultado: o prefixo fica fora da caixa, os dígitos começam com 12px de offset em relação a qualquer outro campo do formulário, e a coluna esquerda dos campos deixa de alinhar. Deveria ser um adorno dentro da borda do campo.

**Tratamento de borda.** Todas as bordas são 1px sólido em duas cores. Não há uso de borda como hierarquia (linha divisória interna vs. delimitação de container). `ReportsView.tsx:87` e `ExpenseManagement.tsx:130` usam `border-t border-border pt-1` para separar o total — 4px de respiro acima de uma linha de 1,35:1 de contraste. O total do mês, que é a conclusão da tela, é separado por algo praticamente invisível.

**Cópia.** Excelente, e é o maior diferencial do produto. Não há placeholder genérico em lugar nenhum. Exemplos: `AmountField.tsx:135` "Não entendi este valor. Use apenas números, como 180,00."; `StudentManagement.tsx:302-305` "O histórico de pagamentos é preservado e continua nos relatórios dos meses já fechados."; `PaymentLauncher.tsx:417` "Esse período ficou nas planilhas."; `StudentProfile.tsx:224` "É o que explica este estorno daqui a seis meses."; `DueTodayList.tsx:146` "Sem telefone — cadastrar". A copy carrega mais do produto do que o visual.

**Ícones.** Não há **nenhum** ícone no produto. `lucide-react@0.469.0` está em `package.json:41` mas grep confirma **zero importações em `src/`**. É dependência morta. Significa que a lista de despesas, os métodos de pagamento e os estados de quitação são distinguidos **só por texto**, aumentando a carga de leitura em telas densas.

**Um detalhe de craft mal resolvido.** `PaymentLauncher.tsx:227-238`: o "Trocar aluno" é um `<button>` com `text-sm underline` — visualmente um link, semanticamente um botão, e é o único caminho de volta do passo 2 para o passo 1 do fluxo mais crítico do sistema. Está a 14px, sublinhado, alinhado à esquerda acima do h1.

---

# B. Filtro anti-IA

Cada padrão verificado por grep no `src/` inteiro. **11 dos 13 não ocorrem.** Isto é informação relevante: o projeto não é um layout gerado.

| Padrão | Ocorre? | Onde | Substituição proposta |
|---|---|---|---|
| Gradiente roxo/índigo→rosa/azul; `indigo`, `violet`, `from-purple-*`, `to-pink-*` | **Não** | grep: 0 ocorrências. Não há **nenhum** `gradient` no projeto. Paleta é marinho `#102544` + coral `#FD6B5E` (`globals.css:32,40`), definida pelo cliente | — (manter) |
| `rounded-xl`/`2xl` + `shadow-lg`/`md` uniformes sem hierarquia | **Parcialmente — ao contrário** | Grep por `shadow*`: **0 ocorrências**. Não há sombra alguma. O problema real é o oposto: `rounded-xl` uniforme em 13 cards **e** no `Modal.tsx:46`, com a mesma borda de 1,35:1, sem distinção de plano | Escala de 3 elevações (seção C): `--shadow-raised` para card, `--shadow-overlay` (marinho) só para modal; raio por papel: 6px controle / 10px card / 14px overlay |
| Grid simétrico de 3 cards com ícone em quadradinho colorido | **Não** | Não existe grid de features. O único `grid` do projeto é `ReportsView.tsx:229` — `grid-cols-2` para comparação de dois períodos, uso funcional | — |
| `backdrop-blur` / glassmorphism | **Não** | grep: 0 ocorrências | — |
| Paleta default `gray-50` + card `white` + borda `gray-200` | **Não na cor, sim no efeito** | Grep por `gray-*`/`slate-*`: **0 ocorrências**. Todos os neutros derivam da marca. Porém `layout.tsx:30` `bg-surface` (branco) + card `bg-surface` (branco) + `border-border` (1,35:1) produz o mesmo achatamento branco-sobre-branco do padrão genérico | Introduzir `--color-surface-sunken: #f4f6fa` como fundo do app; card fica em `#ffffff` e passa a se destacar por diferença de superfície. Elevar `--color-border` para ≥3:1 |
| `hover:scale-105` / `transition-all` genérico | **Não** | grep: 0 ocorrências de ambos. Só `transition-colors`, em 4 lugares | — (adicionar movimento apenas nos 3 pontos do eixo 8) |
| Tipografia sem personalidade | **SIM — a ocorrência mais forte** | `globals.css:80-82`: só pilha de sistema, pendência I-05 admitida em comentário. Pesos usados: apenas `font-medium` (500) e `font-semibold` (600) — zero `font-bold`, zero `font-light`. Escala h1→h2 = 1,11 | Archivo (UI) + Archivo Expanded (títulos), self-hosted por `next/font`. Escala com salto de 1,6 no topo. Pesos 400/500/700 |
| `max-w-7xl mx-auto` como único recurso de layout | **SIM (variante `max-w-3xl`)** | `(app)/layout.tsx:34` e `AppHeader.tsx:34`. Aplicado a **12 rotas** sem exceção, sem um único breakpoint no projeto | Dois arquétipos: `--layout-task: 40rem` (pagamento, chamada, login) e `--layout-desk: 78rem` com grid de 2 colunas a partir de `lg` (relatórios, alunos, despesas, turmas) |
| Emoji no lugar de ícone; badge pill decorativo | **Não** | Nenhum emoji na UI. Os `⚠️` existem **apenas em comentários de código-fonte**, nunca renderizados. O único glifo renderizado é o `×` de `Modal.tsx:63` | Trocar o `×` por SVG 16px, mantendo `aria-label` |
| Espaçamento uniforme 4/8 sem ritmo | **SIM, parcialmente** | Gap raiz varia entre `gap-3`, `gap-4`, `gap-5` e `gap-6` para o mesmo nível hierárquico em 12 telas. E `gap-1.5` para label→input aparece 9× copiado à mão | Ritmo declarado: 4 intra-elemento, 8 label→campo, 16 entre campos, 24 dentro de seção, 40 entre seções. Um token por relação, não por número |
| Simetria perfeita, zero tensão | **SIM** | Toda tela é coluna única centrada de largura fixa. `ReportsView.tsx:229` é 50/50 exato. `login/page.tsx:17` e `change-password/page.tsx:20` centralizam texto | Grid assimétrico 2fr/1fr no arquétipo "mesa de trabalho"; título alinhado à esquerda com peso alto e escala grande criando a tensão |
| Cópia genérica ("Welcome back!") | **Não — ponto mais forte do produto** | Toda a copy é específica de domínio e em pt-BR. `EmptyState.tsx:10-11` documenta a regra: "linguagem do negócio, não de sistema" | — (preservar integralmente) |
| Ícones de biblioteca sem critério | **Não (ausência total)** | `lucide-react@0.469.0` em `package.json:41`, **zero importações em `src/`**. Dependência morta | Ou remover, ou usar conjunto **fechado** de ~8 ícones só para estado e método, nunca decorativos |

**Placar: 3 ocorrências confirmadas** (tipografia sem personalidade, `max-w-*` único, simetria total), **2 parciais** (espaçamento sem ritmo, achatamento branco-sobre-branco por outra causa), **8 ausências confirmadas**.

---

# C. Direção de design proposta

O princípio: **não substituir a identidade, dar-lhe estrutura.** Marinho + coral já é uma identidade de esporte e de gestão. O que falta é o sistema em volta dela.

## C.1 — Cor

**(a) Separar neutros de superfície da rampa de marca.** Hoje todo cinza é marinho diluído (`--color-surface-muted: var(--color-brand-50)`, globals.css:57). Numa tela densa isso satura tudo de azul e faz o coral brigar por atenção.

```css
@theme {
  --color-neutral-0:   #ffffff;
  --color-neutral-25:  #f7f8fa;  /* fundo do app */
  --color-neutral-50:  #eff1f5;  /* superfície recuada, hover de linha */
  --color-neutral-200: #d3d8e0;
  --color-neutral-300: #9aa3b2;  /* borda de controle — 3,1:1 sobre branco */
  --color-neutral-600: #4c5768;
}
```

**(b) Introduzir superfície recuada.** Causa raiz do achatamento: `body` branco + card branco.

```css
--color-surface-sunken: var(--color-neutral-25); /* fundo do <body> */
--color-surface:        var(--color-neutral-0);  /* card, header, modal */
```

O card passa a existir por **diferença de superfície**, não por borda invisível. Custo: uma linha em `layout.tsx:30`.

**(c) Corrigir as três reprovações de contraste.**

```css
--color-border:        var(--color-neutral-200); /* 1,6:1 — só divisória interna */
--color-border-strong: var(--color-neutral-300); /* 3,1:1 — borda de controle, SC 1.4.11 ✅ */
--color-placeholder:   #6b7480;                  /* 4,9:1 — SC 1.4.3 ✅ */
```

**(d) Fundos de estado** — hoje só há a cor do texto; falta o par de superfície, o que obriga os 7 callouts a serem todos cinza:

```css
--color-danger-surface:  #fdecea;  /* texto: --color-danger #b3261e → 6,1:1 ✅ */
--color-success-surface: #e8f2e9;
--color-warning-surface: #fdf1e0;  /* texto: --color-warning #8a5000 → 5,8:1 ✅ */
--color-info-surface:    var(--color-brand-50);
```

Isto resolve de uma vez a divergência de `SignInForm.tsx:74` (erro sobre fundo coral) e dá ao "Faltam R$ 50,00" a superfície de pendência que ele merece.

**Coral, mantido e restrito.** O coral (`accent-400`) continua exclusivo da ação principal. A regra de `globals.css:18` permanece intacta e obrigatória.

## C.2 — Tipografia

**Escolha: Archivo + Archivo Expanded** (Omnibus-Type, OFL, self-host via `next/font`).

Justificativa contra a pilha de sistema atual: a pendência I-05 está aberta e o argumento de `globals.css:78` — "zero requisição de rede" — é resolvido por `next/font`, que faz self-host e elimina o request externo. Custo real: ~55KB para 3 pesos, subset latin, `display: swap`. Justificativa contra Inter/Roboto: Archivo é uma grotesca de contraste baixo desenhada para alta legibilidade em corpo pequeno e sob condições ruins — exatamente o sol na quadra citado em `globals.css:79` — e o eixo **Expanded** dá aos títulos e ao placar de resultado um caráter atlético que nenhuma grotesca neutra dá.

```css
@theme {
  --font-sans: 'Archivo', system-ui, -apple-system, 'Segoe UI', sans-serif;
  --font-display: 'Archivo Expanded', 'Archivo', system-ui, sans-serif;

  /* Salto de 1,6 do corpo para o título de tela; 1,25 dentro do corpo */
  --text-caption:   0.8125rem; --text-caption--line-height:  1.125rem;  /* 13/18 — badge, nunca 12 */
  --text-label:     0.875rem;  --text-label--line-height:    1.25rem;   /* 14/20 */
  --text-body:      1rem;      --text-body--line-height:     1.5rem;    /* 16/24 */
  --text-section:   1.125rem;  --text-section--line-height:  1.5rem;    /* 18/24 — h2, tracking -0.006em */
  --text-title:     1.75rem;   --text-title--line-height:    2rem;      /* 28/32 — h1, display, tracking -0.02em */
  --text-figure:    1.375rem;  --text-figure--line-height:   1.75rem;   /* 22/28 — valor monetário em destaque */
  --text-figure-xl: 2.25rem;   --text-figure-xl--line-height:2.5rem;    /* 36/40 — resultado do mês */

  --font-weight-regular: 400;
  --font-weight-medium:  500;
  --font-weight-bold:    700;   /* hoje inexistente — é o que falta para hierarquia */
}
```

**Por que esses valores.** h1 sobe de 20px para 28px (razão para h2: **1,56**, contra 1,11 hoje) e ganha Expanded + peso 700 — resolve o colapso de hierarquia sem tocar em nenhum outro tamanho. `--text-figure` existe porque o valor monetário é o dado, não anotação. Nenhum tamanho abaixo de 13px, encerrando o `text-xs` dos badges.

**Números, regra única e não-opcional:**

```css
.figure { font-variant-numeric: tabular-nums; font-feature-settings: 'tnum' 1, 'cv05' 1; }
```

Aplicada por um componente `<Money>` obrigatório — elimina os 6 lugares hoje sem `tabular-nums` sem depender de ninguém lembrar.

## C.3 — Espaçamento

Base 4px mantida. O que muda é declarar tokens por **relação**, não por número:

```css
@theme {
  --spacing-hair:    0.25rem;  /*  4 — dentro de um mesmo elemento */
  --spacing-tight:   0.5rem;   /*  8 — label → campo; item → item de lista */
  --spacing-snug:    0.75rem;  /* 12 — padding interno de linha densa */
  --spacing-base:    1rem;     /* 16 — entre campos; padding de card */
  --spacing-loose:   1.5rem;   /* 24 — dentro de uma seção */
  --spacing-section: 2.5rem;   /* 40 — entre seções (hoje 24, insuficiente) */
  --spacing-touch:   2.75rem;  /* 44 — mantido (NFR-47) */
}
```

Ganho concreto: os quatro ritmos de container-raiz colapsam num só. E `--spacing-section: 40px` contra `--spacing-loose: 24px` cria a diferença de 1,67× que hoje não existe entre "nova seção" e "próximo item".

## C.4 — Densidade e elevação

**Dois arquétipos de largura, não um.**

| arquétipo | largura | rotas | por quê |
|---|---|---|---|
| **Tarefa** | `max-w-[40rem]` coluna única, `pb-24` no mobile | `/payments/new`, `/classes/[id]/[weekday]`, `/login`, `/change-password` | Uma pergunta, um caminho. `PaymentLauncher.tsx:24-49` documenta a meta de três toques e a recusa deliberada de recursos. Nada muda além dos tokens |
| **Mesa** | `max-w-[78rem]`, grid `lg:grid-cols-[2fr_1fr]` | `/`, `/students`, `/classes`, `/classes/[id]`, `/reports`, `/expenses`, `/users`, `/branches` | Consulta e comparação, uso prolongado, tela grande. Em `/reports` o resumo+comparação vão para a coluna lateral e as listas ficam na principal |

**Densidade de lista com dois modos, um breakpoint:**

- `< md` (mobile): cartão empilhado — exatamente como está hoje, com alvos de 44px. Preservar.
- `≥ md` (desktop): linha de 48px com colunas alinhadas, ações reveladas em `hover`/`focus-within` no fim da linha. Em `/students` isso troca ~4.000px de rolagem por ~1.900px para 40 alunos.

**Elevação com três níveis e propósito declarado:**

```css
@theme {
  --radius-control: 0.375rem;  /* 6px  — botão, input, select, badge */
  --radius-card:    0.625rem;  /* 10px — card, painel */
  --radius-overlay: 0.875rem;  /* 14px — modal */

  /* Sombras em marinho, nunca preto: preto sobre paleta azul suja a cor */
  --shadow-raised:  0 1px 2px 0 rgb(16 37 68 / 0.06),
                    0 1px 3px 0 rgb(16 37 68 / 0.04);
  --shadow-sticky:  0 1px 0 0 rgb(16 37 68 / 0.08),
                    0 4px 12px -4px rgb(16 37 68 / 0.10);
  --shadow-overlay: 0 12px 32px -8px rgb(16 37 68 / 0.24),
                    0 4px 8px -4px rgb(16 37 68 / 0.16);
}
```

| nível | quem | tratamento |
|---|---|---|
| **0 — recuado** | fundo do app | `--color-surface-sunken`, sem borda |
| **1 — em repouso** | card, linha de lista, painel | `--color-surface` + `--shadow-raised` + `--radius-card`, borda **opcional** |
| **1.5 — fixo** | `AppHeader` | `--shadow-sticky` só quando `scrollY > 0` |
| **2 — sobreposto** | `Modal` | `--shadow-overlay` + `--radius-overlay` + backdrop |

Hoje os quatro são visualmente idênticos. Com isto o modal deixa de ser "um card maior".

## C.5 — Ícones

Manter a ausência como default. Introduzir conjunto **fechado de 8** ícones de `lucide-react` (já instalado), exclusivamente para **estado e método**, nunca decorativos: `Check` (pago), `CircleDashed` (em aberto), `TriangleAlert` (pendência), `Undo2` (estornado), `Banknote`/`Smartphone`/`CreditCard`/`ArrowLeftRight` (dinheiro/PIX/cartão/transferência). Sempre com texto ao lado — nunca cor ou ícone como único indicador. Se a decisão for não usar, remover `lucide-react` de `package.json:41`.

---

# D. Plano de melhorias priorizado

Esforço: P ≤2h · M ≤1 dia · G >1 dia.

## Fase 1 — Fundação (tokens, cor, tipografia)

**1.1 — Corrigir as três reprovações de contraste**
Arquivos: `src/app/globals.css` (linhas 60-61 e novo token), `src/components/ui/Field.tsx:48`, `src/components/ui/AmountField.tsx:115`, `src/components/app/StudentManagement.tsx:129`, `src/components/app/PaymentLauncher.tsx:186`.
Ação: `--color-border-strong: #9aa3b2` (3,1:1), `--color-border: #d3d8e0`, criar `--color-placeholder: #6b7480` (4,9:1) e trocar as 4 ocorrências de `placeholder:text-brand-300`.
Esforço: **P** · Impacto: **alto** (WCAG 1.4.11 + 1.4.3 AA) · Dependências: nenhuma. **Fazer primeiro.**

**1.2 — Corrigir o foco invisível do `WeekdayPicker`**
Arquivo: `src/components/ui/WeekdayPicker.tsx:87-94`.
Ação: adicionar ao array de classes do `<label>`: `has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent-500 has-[:focus-visible]:outline-offset-2`. O `<input>` continua `sr-only`.
Esforço: **P** · Impacto: **alto** (SC 2.4.7, nível A) · Dependências: nenhuma.

**1.3 — Corrigir o checkbox deformado pela regra global**
Arquivo: `src/app/globals.css:120-124`.
Ação: `input:not([type='checkbox']):not([type='radio']), select, textarea { min-height: var(--spacing-touch); }`. Verificar render em `StudentManagement.tsx:136` e `UserManagement.tsx:188`.
Esforço: **P** · Impacto: **médio** · Dependências: nenhuma.

**1.4 — Foco não obscurecido pelo header sticky + skip link**
Arquivos: `src/app/globals.css:107-110`, `src/app/(app)/layout.tsx:22-36`.
Ação: (a) `:focus-visible { scroll-margin-top: 7rem; }`. (b) Skip link como primeiro filho do layout, apontando para `#conteudo`, visível só em foco; adicionar `id="conteudo"` e `tabIndex={-1}` ao `<main>` da linha 34.
Esforço: **P** · Impacto: **alto** (SC 2.4.11 AA + 2.4.1 A) · Dependências: nenhuma.

**1.5 — Corrigir a ordem de foco do `AppHeader`**
Arquivo: `src/components/app/AppHeader.tsx:34-52`.
Ação: inverter a ordem no DOM — `RoleNavigation` antes de `BranchSelector`/`SignOutButton`.
Esforço: **P** · Impacto: **médio** · Dependências: nenhuma.

**1.6 — Expandir `@theme`: neutros, superfície recuada, estados, raio, sombra, espaçamento**
Arquivos: `src/app/globals.css:23-86`; uma linha em `src/app/layout.tsx:30` (`bg-surface` → `bg-surface-sunken`).
Ação: adicionar os blocos completos das seções C.1, C.3 e C.4. **Não remover nada** — os tokens de marca ficam.
Esforço: **M** · Impacto: **alto** (destrava tudo da Fase 2) · Dependências: **1.1**.

**1.7 — Escala tipográfica e fonte institucional (encerra a pendência I-05)**
Arquivos: `src/app/globals.css:76-82`, `src/app/layout.tsx:27-33`.
Ação: `next/font` com Archivo (400/500/700) + Archivo Expanded (700), subset latin, `display: swap`. Adicionar os tokens `--text-*`, `--font-weight-*` e `--font-display` da seção C.2. Ainda **sem** trocar classes nos componentes.
Esforço: **M** · Impacto: **alto** · Dependências: **1.6**. Requer decisão do cliente sobre a fonte — se recusada, aplicar só os tokens `--text-*` sobre a pilha de sistema; a hierarquia melhora mesmo assim.

**1.8 — Componente `<Money>` com `tabular-nums` obrigatório**
Arquivos: novo `src/components/ui/Money.tsx`; substituir em `ExpenseManagement.tsx:118,125,143,177`, `ClassDetailView.tsx:166,226`, `StudentProfile.tsx:204,277,309`, `DueTodayList.tsx:108`, `ReportsView.tsx` (todos os `formatBRL`).
Ação: `<Money cents={n} tone="neutral|positive|negative|pending" size="body|figure|figure-xl" />` encapsulando `formatBRL` de `@/lib/domain/money`.
Esforço: **M** · Impacto: **alto** · Dependências: **1.7**.

## Fase 2 — Kit de componentes

Ordem por número de reimplementações eliminadas.

**2.1 — `FormError` / `Alert`** — elimina ~27 duplicações e a divergência de 2 variantes.
Arquivos: novo `src/components/ui/Alert.tsx`; substituir em `ClassDetailView` (190, 315, 364, 421, 476), `ExpenseManagement` (152, 227, 266, 307, 358), `UserManagement` (203, 251, 299), `BranchManagement` (148, 191, 243), `StudentManagement` (147, 309), `ClassManagement` (218, 267), `StudentProfile` (163, 229), `DueTodayList:89`, `PaymentLauncher:349`, `StudentForm:144`, `EnrollmentModal:288`, `BillingMessageForm:131,137`, `SignInForm:74`, `ChangePasswordForm:99`.
API: `<Alert tone="danger|warning|success|info" data-testid>`, com `role="alert"` para danger/warning e `role="status"` para success/info.
Esforço: **M** · Impacto: **alto** · Dependências: **1.6**.

**2.2 — `SelectField`, `SearchField`, `TextareaField`** — elimina 8 campos sem acessibilidade.
Arquivos: novos `src/components/ui/SelectField.tsx`, `SearchField.tsx`, `TextareaField.tsx`; substituir em `ClassManagement.tsx:192-214`, `EnrollmentModal.tsx:198-224`, `ExpenseManagement.tsx:419-439`, `PaymentLauncher.tsx:252-277,326-345`, `StudentManagement.tsx:118-131`, `PaymentLauncher.tsx:174-189`, `BillingMessageForm.tsx:90-107`.
API: espelhar `Field.tsx` — mesmo `label`/`error`/`hint`, mesmo `useId`, mesmo `aria-invalid`/`aria-describedby`, mesmo `data-testid` obrigatório.
Esforço: **M** · Impacto: **alto** · Dependências: **1.1**, **1.6**.

**2.3 — `Card`** — elimina 13 duplicações e 2 raios divergentes.
Arquivos: novo `src/components/ui/Card.tsx`; substituir em `DueTodayList:98`, `StudentManagement:166`, `ClassDetailView:160,215`, `ClassManagement:96`, `UserManagement:103`, `ExpenseManagement:103,167`, `BranchManagement:90`, `ReportsView:69,119,154,201,287`, `TeacherPanel:49`, `PaymentLauncher:204`, `StudentProfile:122,296`, `classes/[id]/[weekday]/page.tsx:119`.
API: `<Card as="li|div|section" density="comfortable|compact" interactive?>`.
Esforço: **M** · Impacto: **alto** · Dependências: **1.6**.

**2.4 — `Badge` de status** — elimina 6 duplicações e o `text-xs`.
Arquivos: novo `src/components/ui/Badge.tsx`; substituir em `StudentManagement:179`, `StudentProfile:94,111`, `ClassManagement:107`, `UserManagement:110`, `BranchManagement:96`.
Esforço: **P** · Impacto: **médio** · Dependências: **1.6**, **1.7**.

**2.5 — `Callout`** — elimina 7 duplicações e dá cor aos avisos.
Arquivos: novo `src/components/ui/Callout.tsx`; substituir em `AmountField:152`, `ClassDetailView:174`, `BranchManagement:78`, `ChangePasswordForm:58`, `StudentProfile:336`, `DueTodayList:174`, `BillingMessageForm:123`.
Esforço: **P** · Impacto: **médio** · Dependências: **2.1**.

**2.6 — `LinkButton`** — elimina 6 botões escritos à mão.
Arquivos: novo `src/components/ui/LinkButton.tsx` (compartilhando `VARIANT_CLASSES` com `Button.tsx:25-31`); substituir em `OwnerPanel:49,67`, `ClassDetailView:125`, `DueTodayList:201`, `TeacherPanel:49`. Fazer `error.tsx:46` importar `Button`.
Bônus: unifica o hover divergente (`hover:bg-accent-300` vs `hover:bg-accent-500`) — **padronizar em escurecer**, `accent-500`.
Esforço: **P** · Impacto: **médio** · Dependências: nenhuma.

**2.7 — `PageHeader`** — elimina 9 duplicações em 2 formatos.
Arquivos: novo `src/components/ui/PageHeader.tsx`; substituir em `StudentManagement:106`, `ClassManagement:73`, `UserManagement:80`, `BranchManagement:64`, `ExpenseManagement:89`, `ClassDetailView:99`, `StudentProfile:87`, `BillingMessageForm:78`, `classes/[id]/[weekday]/page.tsx:80`.
API: `<PageHeader title back?={{href,label}} action?={ReactNode} meta?={ReactNode} />`.
Esforço: **M** · Impacto: **alto** (é onde a nova hierarquia tipográfica aparece) · Dependências: **1.7**.

**2.8 — Ajustes de craft no `Modal`, `Button` e `AmountField`**
Arquivos: `src/components/ui/Modal.tsx:46,63`, `src/components/ui/Button.tsx:28,49`, `src/components/ui/AmountField.tsx:89-120`.
Ação: (a) `Modal` recebe `--shadow-overlay` + `--radius-overlay`; `×` vira SVG 16px mantendo `aria-label`. (b) `Button` disabled troca `opacity-50` por par de cor dedicado (~4,8:1). (c) `AmountField` move o `R$` para dentro da borda do campo (wrapper `relative` + `<span absolute left-3>` + `pl-10`).
Esforço: **M** · Impacto: **médio** · Dependências: **1.6**.

## Fase 3 — Telas

**3.1 — `loading.tsx` para as rotas dinâmicas**
Arquivos: novos `src/app/(app)/loading.tsx` e específicos em `students/`, `reports/`, `expenses/`, `classes/`, `students/[id]/`, `classes/[id]/`.
Ação: skeletons com a **forma do conteúdo esperado**, não spinner. Todas as 12 rotas são `force-dynamic`; `/students/page.tsx:35-37` faz N+1 consultas.
Esforço: **M** · Impacto: **alto** (maior ganho de percepção de velocidade, sem tocar no backend) · Dependências: **2.3**.

**3.2 — `not-found.tsx` em pt-BR**
Arquivos: novos `src/app/not-found.tsx` e `src/app/(app)/not-found.tsx`.
Ação: `notFound()` é chamado em `classes/[id]/page.tsx:33`, `students/[id]/page.tsx:32` e `classes/[id]/[weekday]/page.tsx:50,61,65` — hoje todos caem na tela do Next em inglês. Copy no tom do produto e caminho de volta.
Esforço: **P** · Impacto: **alto** (5 caminhos ativos hoje quebrados) · Dependências: **2.6**.

**3.3 — Introduzir o breakpoint `md` nas listas**
Arquivos: `src/components/ui/Card.tsx` (novo modo `row`), `StudentManagement.tsx:162-234`, `UserManagement.tsx:99-142`, `ExpenseManagement.tsx:163-201`, `ClassManagement.tsx:92-137`, `ClassDetailView.tsx:207-274`.
Ação: `< md` mantém o cartão exatamente como está; `≥ md` vira linha de 48px com ações reveladas em `group-hover`/`group-focus-within` (nunca só em hover).
Esforço: **G** · Impacto: **alto** para o uso diário do administrativo · Dependências: **2.3**, **1.8**.

**3.4 — Arquétipos de largura**
Arquivos: `src/app/(app)/layout.tsx:34`, `src/components/app/AppHeader.tsx:34`, `src/app/(app)/reports/page.tsx`, `src/components/app/ReportsView.tsx:57`.
Ação: substituir o `max-w-3xl` único por classe controlada por rota (C.4). Em `/reports`, mover Resultado + Comparação para coluna lateral `lg:`. Tornar `pb-24` condicional a `md:pb-8`.
Esforço: **G** · Impacto: **alto** · Dependências: **3.3**.

**3.5 — Hierarquia numérica nas telas financeiras**
Arquivos: `ReportsView.tsx:87-98`, `ExpenseManagement.tsx:130-146`, `DueTodayList.tsx:107-120`.
Ação: resultado do mês em `--text-figure-xl` (36px, peso 700, tabular); valores de linha em `--text-figure` (22px). Trocar o `border-t border-border pt-1` por separação real.
Esforço: **M** · Impacto: **alto** · Dependências: **1.8**.

**3.6 — Confirmação de operação concluída**
Arquivos: `PaymentLauncher.tsx:151`, `StudentManagement.tsx:87`, `ExpenseManagement.tsx:81`, `ClassDetailView.tsx:92`, `UserManagement.tsx:73`, `BranchManagement.tsx:57`.
Ação: hoje a operação bem-sucedida fecha o modal e dá `router.refresh()` em silêncio; no pagamento o dono é redirecionado para `/` sem sinal de gravação. Adicionar confirmação efêmera com `role="status"` — no caso do pagamento, no topo da home, com nome do aluno e valor.
Esforço: **M** · Impacto: **alto** (tela crítica do produto) · Dependências: **2.1**.

**3.7 — "Trocar aluno" como controle de verdade**
Arquivo: `src/components/app/PaymentLauncher.tsx:227-238`.
Ação: único caminho de volta do fluxo mais crítico, hoje um `<button>` de 14px estilizado como link. Trocar por `<Button variant="ghost">` com alvo de 44px.
Esforço: **P** · Impacto: **médio** · Dependências: **2.6**.

## Fase 4 — Refinamento

**4.1 — Movimento nos três pontos que pedem**
Arquivos: `Modal.tsx:38-48`, `StudentForm.tsx:94`, `EnrollmentModal.tsx:226`.
Ação: (a) modal com fade do backdrop + `translateY(8px)→0` em 180ms `ease-out` via `@starting-style`. (b) revelação dos blocos condicionais com `grid-template-rows: 0fr→1fr` em 200ms — evita o salto de ~280px. Ambos já cobertos pelo `prefers-reduced-motion` de `globals.css:127-134`.
Esforço: **M** · Impacto: **médio** · Dependências: **2.8**.

**4.2 — Sombra do header ao rolar**
Arquivo: `src/components/app/AppHeader.tsx:31`.
Ação: `--shadow-sticky` aplicada só com `scrollY > 0`. Hoje o header sticky é indistinguível do conteúdo ao rolar.
Esforço: **P** · Impacto: **baixo** · Dependências: **1.6**.

**4.3 — Decidir sobre `lucide-react`**
Arquivos: `package.json:41`, opcionalmente `src/components/ui/StatusIcon.tsx`.
Ação: ou introduzir o conjunto fechado de 8 ícones (C.5), ou remover a dependência morta.
Esforço: **P** (remover) / **M** (introduzir) · Impacto: **baixo** · Dependências: **2.4**.

**4.4 — Ritmo vertical unificado**
Arquivos: os 12 componentes de tela listados no eixo 4.5.
Ação: substituir `gap-3/4/5/6` do container-raiz pelos tokens de C.3.
Esforço: **M** · Impacto: **médio** · Dependências: **1.6**, **2.7**.

**4.5 — Login e troca de senha alinhados à esquerda**
Arquivos: `src/app/login/page.tsx:17`, `src/app/change-password/page.tsx:20`.
Ação: remover `text-center`; título em `--text-title` + `--font-display`. O produto inteiro alinha à esquerda; estas duas telas são as únicas centradas, e são a primeira impressão.
Esforço: **P** · Impacto: **baixo** · Dependências: **1.7**.

## Grafo de dependências

```
1.1 ──┬─→ 1.6 ──┬─→ 1.7 ──┬─→ 1.8 ──┬─→ 3.5
      │         │         │         └─→ 3.3 ──→ 3.4
      │         ├─→ 2.1 ──┼─→ 2.5
      │         │         └─→ 3.6
      │         ├─→ 2.3 ──┬─→ 3.1
      │         │         └─→ 3.3
      │         ├─→ 2.4 ──→ 4.3
      │         ├─→ 2.8 ──→ 4.1
      │         ├─→ 4.2
      │         ├─→ 4.4
      │         └─→ 2.7 (dep. 1.7)
      └─→ 2.2
1.2, 1.3, 1.4, 1.5  →  independentes, fazer em paralelo
2.6 → 3.2, 3.7      →  independente da Fase 1
```

**Se houver orçamento para uma única sequência:** 1.1 → 1.2 → 1.3 → 1.4 → 1.5 → 3.2 → 3.1. Todas de esforço P/M, corrigem 5 falhas WCAG reais e dois estados ausentes que hoje quebram fluxos ativos, e não exigem nenhuma decisão de design pendente do cliente.

---

## Limites desta auditoria

- O agente leu código, **não** executou nem viu a aplicação renderizada. Afirmações sobre altura de linha, salto de layout e deformação do checkbox são derivadas das classes CSS e da cascata do Tailwind v4, e devem ser confirmadas em tela.
- Contrastes foram calculados a partir dos hex de `globals.css` pela fórmula WCAG 2.x. Recomendado reconferir 1.1 com ferramenta antes de fechar.
- Não foram abertos: nenhum `*.test.tsx`, `next.config.ts`, `postcss.config`, `middleware.ts`, `prisma/`, nem os módulos de `src/lib/`. Se houver estilo em algum deles, não está coberto.
- O escopo dado ao agente dizia "29 componentes em `src/components/app/`"; o número correto é **21 arquivos não-teste** (29 é a contagem total de arquivos, incluindo testes). Todos os 21 foram lidos.
- A troca de fonte (1.7) depende de decisão do cliente sobre a pendência I-05 declarada em `globals.css:77`. Todos os demais itens são independentes dela.
