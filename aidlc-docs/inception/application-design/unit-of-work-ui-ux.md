# Unidades de Trabalho — Ciclo de Redesign de UI/UX

**Estágio**: INCEPTION — Units Generation, Parte 2
**Gerado em**: 2026-08-03T22:45:00Z
**Base**: `unit-of-work-plan-ui-ux.md` (5 questões respondidas) · `execution-plan-ui-ux.md` · `ui-ux-audit/audit-report.md` seção D

**Decomposição**: 4 unidades, U5 a U8, espelhando as 4 fases do plano da auditoria.
**Sequência**: U5 → U6 → U7 → U8, estritamente sequencial. Sem paralelismo.
**Commit base**: `a50db75` — ponto de retorno de todas as unidades.

---

## Estratégia de organização de código

**Brownfield — seguir a estrutura existente.** Nenhum diretório novo fora do que já existe:

```text
src/app/globals.css              fundação de tokens          (U5)
src/app/layout.tsx               fonte e superfície          (U5)
src/components/ui/               7 primitivos + 10 novos     (U5, U6)
src/components/app/              21 componentes de tela      (U6, U7, U8)
src/app/(app)/                   layouts, rotas, loading,
                                 not-found                   (U7)
```

Não serão criados: diretório de design system separado, pacote de tokens, biblioteca externa.
A convenção de `data-testid` obrigatório na assinatura, já imposta pelo type-checker nos
primitivos existentes, vale para os 10 novos.

**Intocados por qualquer unidade**: `src/lib/domain/`, `src/lib/actions/`, `src/lib/db/`,
`src/lib/schemas/`, `src/lib/infra/`, `prisma/`, `middleware.ts`, `next.config.ts`.

---

## U5 — Fundação

**Responsabilidade**: estabelecer o sistema de tokens e corrigir as falhas de acessibilidade
que não dependem de nada.

**Itens**: 1.1 a 1.8 (8 itens · 5P + 3M)
**Histórias**: US-UI-06, US-UI-08, US-UI-09, US-UI-10
**Depende de**: nada
**Commit**: `feat(u5): fundação de tokens e correções de acessibilidade`

### Ordem interna aprovada (Questão 5 = A)

| # | Item | O quê | Esforço |
| - | ---- | ----- | ------- |
| 1 | 1.1 | Contraste de borda, borda forte e placeholder | P |
| 2 | 1.2 | Foco visível no `WeekdayPicker` | P |
| 3 | 1.3 | Checkbox deformado pela regra global | P |
| 4 | 1.4 | `scroll-margin-top` + skip link | P |
| 5 | 1.5 | Ordem de foco do `AppHeader` | P |
| 6 | 1.6 | `@theme` — neutros, superfície recuada, estados, raio, sombra, espaçamento | M |
| 7 | 1.7 | Escala tipográfica + Archivo via `next/font` | M |
| 8 | 1.8 | Componente `Money` | M |

As cinco primeiras não dependem de nada e corrigem quatro falhas WCAG, duas de nível A. Ficam
entregues antes de o item mais arriscado do ciclo (1.7) ser tocado.

### Arquivos afetados

`src/app/globals.css` · `src/app/layout.tsx` · `src/components/ui/Field.tsx` ·
`AmountField.tsx` · `WeekdayPicker.tsx` · `src/components/app/AppHeader.tsx` ·
`StudentManagement.tsx` · `PaymentLauncher.tsx` · `src/app/(app)/layout.tsx` ·
**novo** `src/components/ui/Money.tsx` · mais os pontos de substituição de `formatBRL`

### Critério de conclusão

- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` verdes
- [ ] `pnpm test:e2e` verde — **obrigatório** (fonte + CSP, risco R-01)
- [ ] Verificação em tela de US-UI-06, 08, 09 e 10
- [ ] Critérios anti-IA AI-06 e AI-07 medidos
- [ ] Relatório dos testes ajustados (RNF-UI-12)
- [ ] Commit criado

### Risco específico

**R-01 vive aqui.** O item 1.7 introduz `next/font` sob um CSP com nonce por requisição e
`strict-dynamic`. É a mesma classe de interação que deixou a aplicação inteira não-interativa em
2026-08-03. RNF-UI-16 proíbe relaxar `style-src`/`font-src`; o e2e é a única verificação que pega.

---

## U6 — Kit de componentes

**Responsabilidade**: criar os 10 primitivos e eliminar as ~70 reimplementações.

**Itens**: 2.1 a 2.8 (8 itens · 3P + 5M)
**Histórias**: US-UI-11
**Depende de**: U5 (todos os primitivos consomem os tokens)
**Commit**: `feat(u6): kit de componentes`

### Itens

| # | Item | Componente | Elimina | Esforço |
| - | ---- | ---------- | ------- | ------- |
| 1 | 2.1 | `Alert` | ~27 duplicações, 2 variantes divergentes | M |
| 2 | 2.2 | `SelectField`, `SearchField`, `TextareaField` | 8 campos sem acessibilidade | M |
| 3 | 2.3 | `Card` | 13 duplicações, 2 raios divergentes | M |
| 4 | 2.4 | `Badge` | 6 duplicações e o `text-xs` | P |
| 5 | 2.5 | `Callout` | 7 duplicações, todas cinza | P |
| 6 | 2.6 | `LinkButton` | 6 botões à mão + hover divergente | P |
| 7 | 2.7 | `PageHeader` | 9 duplicações em 2 formatos | M |
| 8 | 2.8 | Craft em `Modal`, `Button`, `AmountField` | — | M |

### Arquivos afetados

**Novos** em `src/components/ui/`: `Alert.tsx`, `SelectField.tsx`, `SearchField.tsx`,
`TextareaField.tsx`, `Card.tsx`, `Badge.tsx`, `Callout.tsx`, `LinkButton.tsx`, `PageHeader.tsx`
**Alterados**: `Modal.tsx`, `Button.tsx`, `AmountField.tsx` e os 21 componentes de `app/` nos
pontos de substituição

### Critério de conclusão

- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` verdes
- [ ] Verificação em tela de US-UI-11
- [ ] Critério anti-IA AI-06 atinge zero ocorrências de raio avulso
- [ ] Todo primitivo novo exige `data-testid` na assinatura
- [ ] Relatório dos testes ajustados
- [ ] Commit criado

### Risco específico

**R-02 concentra-se aqui.** É a unidade que mais toca markup existente. Os `data-testid`
protegem a maior parte dos testes, mas não os que dependem de estrutura de DOM.

---

## U7 — Telas

**Responsabilidade**: os estados ausentes, a mudança de comportamento e a densidade de desktop.

**Itens**: 3.1 a 3.7 (7 itens · 2P + 3M + 2G)
**Histórias**: US-UI-01, US-UI-02, US-UI-03, US-UI-04, US-UI-05 (parte), US-UI-07
**Depende de**: U6 (usa `Card`, `Alert`, `LinkButton`, `PageHeader`, `Money`)
**Commit**: `feat(u7): estados de rota, confirmações e densidade de desktop`

### Itens

| # | Item | O quê | Esforço |
| - | ---- | ----- | ------- |
| 1 | 3.2 | `not-found.tsx` em pt-BR | P |
| 2 | 3.7 | "Trocar aluno" como controle de verdade | P |
| 3 | 3.1 | `loading.tsx` com skeleton por forma | M |
| 4 | 3.5 | Hierarquia numérica nas telas financeiras | M |
| 5 | 3.6 | Confirmação de operação nos 6 fluxos | M |
| 6 | 3.3 | Breakpoint `md` — densidade de lista | **G** |
| 7 | 3.4 | Arquétipos de largura | **G** |

3.3 e 3.4 ficam por último e juntos: são interdependentes, e separá-los deixaria a unidade num
estado visualmente incoerente para a conferência em tela.

### Arquivos afetados

**Novos**: `src/app/not-found.tsx`, `src/app/(app)/not-found.tsx`, `src/app/(app)/loading.tsx`
e `loading.tsx` específicos em `students/`, `reports/`, `expenses/`, `classes/`,
`students/[id]/`, `classes/[id]/`
**Alterados**: `src/app/(app)/layout.tsx`, `AppHeader.tsx`, `PaymentLauncher.tsx`,
`StudentManagement.tsx`, `UserManagement.tsx`, `ExpenseManagement.tsx`, `ClassManagement.tsx`,
`ClassDetailView.tsx`, `ReportsView.tsx`, `DueTodayList.tsx`, `BranchManagement.tsx`

### Critério de conclusão

- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` verdes
- [ ] `pnpm test:e2e` verde — **obrigatório** (mudança de comportamento)
- [ ] Verificação em tela das 6 histórias
- [ ] Critério anti-IA AI-08 passa a ✅
- [ ] RNF-UI-24 verificado: alvos de 44px no mobile não regridem
- [ ] RNF-UI-23 verificado: meta de três toques preservada
- [ ] Relatório dos testes ajustados
- [ ] Commit criado

### Risco específico

Unidade mais pesada e única com itens de esforço G. O item 3.6 é o único do ciclo que **altera
comportamento funcional**, não aparência.

---

## U8 — Refinamento

**Responsabilidade**: movimento, ritmo vertical, ícones e alinhamento.

**Itens**: 4.1 a 4.5 (5 itens · 3P + 2M)
**Histórias**: **nenhuma** — corresponde ao escopo excluído
**Depende de**: U7
**Commit**: `feat(u8): refinamento visual`

### Itens

| # | Item | O quê | Esforço |
| - | ---- | ----- | ------- |
| 1 | 4.2 | Sombra do header ao rolar | P |
| 2 | 4.5 | Login e troca de senha alinhados à esquerda | P |
| 3 | 4.3 | Conjunto fechado de 8 ícones | P/M |
| 4 | 4.1 | Movimento nos três pontos que saltam | M |
| 5 | 4.4 | Ritmo vertical unificado | M |

### Critério de conclusão

- [ ] `pnpm typecheck` · `pnpm lint` · `pnpm test` verdes
- [ ] Critérios anti-IA AI-09 e AI-10 passam a ✅
- [ ] RNF-UI-33 verificado: `prefers-reduced-motion` respeitado
- [ ] Verificação em tela do conjunto
- [ ] Commit criado

### Por que não tem história

Decisão registrada na Questão 6 do planejamento de histórias. Estes itens não têm narrativa de
usuário articulável — são refinamento de craft. São verificados pelos critérios anti-IA e pelos
RNF, não por narrativa. Fabricar "como desenvolvedor, quero…" seria antipadrão.

---

## Verificação de alocação

| Fase do plano | Itens | Unidade | Conferido |
| ------------- | ----- | ------- | --------- |
| Fase 1 | 1.1 – 1.8 | U5 | ✅ 8 itens |
| Fase 2 | 2.1 – 2.8 | U6 | ✅ 8 itens |
| Fase 3 | 3.1 – 3.7 | U7 | ✅ 7 itens |
| Fase 4 | 4.1 – 4.5 | U8 | ✅ 5 itens |
| **Total** | | | **28 itens, cada um em exatamente uma unidade** |

Nenhum item duplicado entre unidades. Nenhum item órfão.
