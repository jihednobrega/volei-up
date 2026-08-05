# Matriz de Dependências entre Unidades — Ciclo de UI/UX

**Estágio**: INCEPTION — Units Generation, Parte 2
**Gerado em**: 2026-08-03T22:50:00Z

---

## Matriz

Leitura: a linha **depende** da coluna.

| ↓ depende de → | U5 | U6 | U7 | U8 |
| -------------- | -- | -- | -- | -- |
| **U5** Fundação | — | ❌ | ❌ | ❌ |
| **U6** Kit | ✅ | — | ❌ | ❌ |
| **U7** Telas | ✅ | ✅ | — | ❌ |
| **U8** Refinamento | ✅ | ✅ | ✅ | — |

**Sem dependência circular.** A matriz é estritamente triangular inferior — cada unidade depende
apenas das anteriores, nunca das posteriores.

## Grafo

```text
U5 Fundação
   |
   |  tokens de @theme  (cor, tipografia, raio, sombra, espaçamento)
   v
U6 Kit de componentes
   |
   |  API de props dos 10 primitivos
   v
U7 Telas
   |
   |  composição estabilizada das telas
   v
U8 Refinamento
```

---

## Contratos compartilhados

Os dois pontos onde uma unidade entrega algo de que a seguinte depende. Quebrá-los quebra a
unidade seguinte.

### Contrato 1 — Tokens de `@theme` (U5 → U6, U7, U8)

Produzido por U5 em `src/app/globals.css`. Consumido por todas as unidades seguintes.

| Grupo | Tokens |
| ----- | ------ |
| Cor | `--color-neutral-*`, `--color-surface-sunken`, `--color-border`, `--color-border-strong`, `--color-placeholder`, `--color-{danger,success,warning,info}-surface` |
| Tipografia | `--font-sans`, `--font-display`, `--text-{caption,label,body,section,title,figure,figure-xl}`, `--font-weight-{regular,medium,bold}` |
| Forma | `--radius-{control,card,overlay}` |
| Elevação | `--shadow-{raised,sticky,overlay}` |
| Espaçamento | `--spacing-{hair,tight,snug,base,loose,section,touch}` |

**Regra**: nenhum token de marca existente é removido. U5 apenas acrescenta. `--spacing-touch`
permanece em `2.75rem` (NFR-47).

### Contrato 2 — API de props dos primitivos (U6 → U7, U8)

Produzido por U6. Consumido por U7 em ~70 pontos de substituição.

| Componente | Assinatura acordada |
| ---------- | ------------------- |
| `Alert` | `tone: danger \| warning \| success \| info` · `data-testid` obrigatório |
| `Card` | `as: li \| div \| section` · `density: comfortable \| compact` · `interactive?` |
| `Badge` | `tone: neutral \| success \| warning \| danger` |
| `Callout` | `tone: info \| warning \| success` |
| `SelectField` / `SearchField` / `TextareaField` | espelham `Field.tsx`: `label`, `error`, `hint`, `useId`, `aria-invalid`, `aria-describedby` |
| `LinkButton` | compartilha `VARIANT_CLASSES` com `Button.tsx` |
| `PageHeader` | `title` · `back?: {href,label}` · `action?` · `meta?` |
| `Money` | `cents` · `tone: neutral \| positive \| negative \| pending` · `size: body \| figure \| figure-xl` |

**Regra**: `data-testid` é obrigatório na assinatura de todo primitivo, imposto pelo type-checker,
conforme a convenção já vigente nos 7 existentes.

**Ponto de atenção**: este é o contrato mais caro de errar do ciclo. É por isso que a Functional
Design executa **apenas em U6** — para fixá-lo antes de 70 pontos de chamada dependerem dele.

---

## O que NÃO é dependência

Registro explícito, porque a ausência é informação de segurança para quem executar:

| Módulo | Situação |
| ------ | -------- |
| `src/lib/domain/` | **Nenhuma unidade depende nem altera.** `Money` apenas encapsula `formatBRL`, sem tocá-lo |
| `src/lib/actions/` | Nenhuma alteração. Assinaturas de server action inalteradas |
| `src/lib/db/` | Nenhuma alteração |
| `src/lib/schemas/` | Nenhuma alteração. Validação zod intacta |
| `prisma/` | Nenhuma alteração. Sem migração |
| `middleware.ts` | Nenhuma alteração de lógica. RNF-UI-16 **proíbe** relaxar o CSP que ele aplica |
| `next.config.ts` | Nenhuma alteração |

**Consequência**: nenhuma unidade pode quebrar regra de negócio, permissão, cálculo monetário ou
o modelo de dados. Se um teste de domínio falhar durante este ciclo, é sinal de erro na execução,
não de mudança esperada.

---

## Estratégia de reversão

Com o commit base `a50db75` e um commit por unidade:

| Situação | Ação |
| -------- | ---- |
| U8 saiu errada | `git revert` do commit de U8. U5, U6 e U7 permanecem |
| U7 saiu errada | `git revert` de U7. U8 ainda não existe |
| U6 saiu errada | `git revert` de U6 — mas U7 e U8 dependem dela e ainda não existirão |
| U5 saiu errada | `git reset --hard a50db75` volta ao estado pré-ciclo |

Como a sequência é estritamente linear e nenhuma unidade posterior é construída antes da anterior
ser aprovada, **nunca haverá necessidade de reverter uma unidade que já tenha dependentes
construídos**.

---

## Pontos de verificação de integração

| Momento | O que verificar |
| ------- | --------------- |
| Fim de U5 | Tokens resolvem em todas as telas; nenhuma tela quebrou visualmente por token faltante; e2e verde (CSP + fonte) |
| Fim de U6 | Os 70 pontos de substituição compilam e os testes passam; nenhum primitivo sem `data-testid` |
| Fim de U7 | Comportamento novo (confirmações) não quebra os 3 e2e; mobile inalterado abaixo de `md` |
| Fim de U8 | `prefers-reduced-motion` respeitado; nenhum movimento introduzido fora dos 3 pontos aprovados |
| Build and Test | Verificação consolidada das 4 unidades |
