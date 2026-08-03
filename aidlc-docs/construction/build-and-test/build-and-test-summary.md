# Resumo de Build and Test

**Estágio**: CONSTRUCTION — Build and Test
**Executado em**: 2026-08-03

---

## Estado do build

| | |
| --- | --- |
| Ferramenta | Next.js 15.1.4, pnpm 9.15, Node 24 |
| **Status** | ✅ **Sucesso** |
| Rotas compiladas | 16 — 2 estáticas, 14 dinâmicas |
| Middleware | 83 kB |
| JS compartilhado | 105 kB |

⚠️ **O build falhou na primeira tentativa**, e a causa está registrada abaixo.

---

## Execução dos testes

### Unitários — ✅ executados

| | |
| --- | --- |
| Total | **582** |
| Passaram | 582 |
| Falharam | 0 |
| Arquivos | 39 |

### Cobertura — 🔴 abaixo da meta

| Área | Atual | Meta |
| ---- | ----: | ---: |
| `src/lib/domain` | **100%** | 100% ✅ |
| Global | **37,3%** | 70% 🔴 |

Não é regressão. É a **DT-01 e a DT-03**, medidas e adiadas por decisão em 01/08.

### Lint e tipos — ✅ executados

```
typecheck  limpo
lint       limpo (1 aviso de estilo pré-existente)
```

### Integração — ⏳ não executados

Exigem banco provisionado. 8 cenários especificados.

### Ponta a ponta — ⏳ não executados

Exigem banco e navegador. 8 cenários especificados, com E-01 e E-03 marcados como os que
invalidam a entrega se falharem.

### Desempenho — ⏳ não executados

4 cenários especificados. **O perfil de carga foi redefinido**: duas pessoas usam o sistema, então
o que importa é latência percebida no 4G, não vazão.

### Segurança — 🟡 parcial

Auditoria de dependências e sete verificações estruturais rodam na suíte. Cinco cenários
dependem de ambiente.

---

## ⚠️ O que o build encontrou, e nada antes tinha pego

**`Module not found: @node-rs/argon2-wasm32-wasi`** e **`UnhandledSchemeError: node:crypto`**.

O `middleware.ts` importava `@/lib/auth`, que arrasta Prisma, argon2 e `AsyncLocalStorage`. O
middleware roda no **ambiente de borda**, onde nada disso existe.

### Por que só apareceu agora

| Verificação | Pegaria? | Por quê |
| ----------- | -------- | ------- |
| `tsc --noEmit` | ❌ | Os tipos estão corretos |
| 582 testes | ❌ | Rodam no Node, onde os módulos existem |
| ESLint | ❌ | Não é questão de estilo nem de importação proibida |
| **`next build`** | ✅ | É o único que separa borda de servidor |

**É a terceira vez neste projeto que uma classe inteira de erro só aparece quando o comando
correspondente roda pela primeira vez.** As anteriores foram o `parseCents` e o `NaN` da
matrícula.

### Correção

`src/lib/auth.config.ts` criado com o que é compatível com a borda — sessão, páginas, callbacks.
`auth.ts` passou a importá-lo e acrescentar só o que precisa de servidor. O middleware importa a
configuração, nunca o `auth`.

A divisão está explicada no cabeçalho do arquivo novo, com o motivo e o modo de falha.

---

## Estado geral

| Item | Situação |
| ---- | -------- |
| Build | ✅ Sucesso |
| Testes unitários | ✅ 582 passando |
| Tipos e lint | ✅ Limpos |
| Cobertura global | 🔴 Abaixo da meta (DT-03) |
| Integração, ponta a ponta, desempenho | ⏳ Exigem banco (DT-04) |
| **Pronto para Operações** | ⚠️ **Não sem o banco** |

---

## O que falta antes de entregar ao cliente

Em ordem de precedência.

### 1. Provisionar banco e rodar o que depende dele

Gera a primeira migração, executa integração, ponta a ponta e desempenho. É o maior bloco de
incerteza restante — **três unidades de esquema nunca foram aplicadas a um banco**.

### 2. Pagar a DT-01

A camada de ações está em 0%. Foi onde morou o defeito do `parseCents` por três unidades, e é
onde vive a decisão de destinatário da cobrança.

### 3. Levar o texto padrão de cobrança ao cliente

A primeira mensagem que sair do sistema sairá com ele, em nome da escola.

### 4. Renegociação comercial

Sinalizada desde a Inception. O escopo cresceu sobre a base orçada.

---

## Arquivos gerados neste estágio

| Arquivo | Conteúdo |
| ------- | -------- |
| `build-instructions.md` | Pré-requisitos, passos, e os dois erros de borda |
| `unit-test-instructions.md` | Execução, cobertura, e os testes que travam decisões |
| `integration-test-instructions.md` | 8 cenários, do mais consequente ao menos |
| `performance-test-instructions.md` | 4 cenários, e o que **não** medir |
| `e2e-test-instructions.md` | 8 cenários, celular como padrão |
| `security-test-instructions.md` | O que já roda e o que falta |
| `build-and-test-summary.md` | Este arquivo |
