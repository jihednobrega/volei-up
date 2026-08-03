# Instruções de Build

**Estágio**: CONSTRUCTION — Build and Test
**Última execução real**: 2026-08-03 — ✅ sucesso, 16 rotas compiladas

---

## Pré-requisitos

| Item | Versão | Observação |
| ---- | ------ | ---------- |
| Node.js | 22 ou superior | Definido em `package.json` |
| pnpm | 9.15 | Instalado via corepack |
| PostgreSQL | 16+ | Neon em produção; local em desenvolvimento |

### Variáveis de ambiente

Copie `.env.example` para `.env.local` e preencha.

| Variável | Uso | Necessária no build? |
| -------- | --- | -------------------- |
| `DATABASE_URL` | Endpoint **com pool** | Sim, para gerar o cliente Prisma |
| `DIRECT_URL` | Endpoint **sem pool** | Só para migrações |
| `AUTH_SECRET` | Assinatura do token de sessão | Sim |
| `SEED_OWNER_EMAIL` | Primeiro dono | Só na semente |
| `SEED_OWNER_PASSWORD` | Senha inicial do dono | Só na semente |
| `CUTOFF_DATE` | Data de corte, `AAAA-MM-DD` | Só na semente de produção |

⚠️ O build **não conecta ao banco**. Um `DATABASE_URL` sintaticamente válido basta para compilar;
o valor real só importa em execução.

---

## Passos

### 1. Instalar dependências

```bash
pnpm install --frozen-lockfile
```

`--frozen-lockfile` recusa divergência com o arquivo de bloqueio. Sem ele, uma dependência
poderia mudar silenciosamente entre a máquina do desenvolvedor e a produção.

### 2. Gerar o cliente Prisma

```bash
pnpm db:generate
```

⚠️ **Obrigatório antes do build.** O cliente é gerado dentro de `node_modules` e não é versionado;
sem este passo, a compilação falha com tipos ausentes de `@prisma/client`.

### 3. Compilar

```bash
pnpm build
```

### 4. Conferir o resultado

Saída esperada: **16 rotas**, sendo 2 estáticas (`/login`, `/_not-found`) e 14 dinâmicas.

```
Route (app)                              Size     First Load JS
┌ ƒ /                                    2.74 kB         112 kB
├ ƒ /classes/[id]/[weekday]              175 B           109 kB
├ ƒ /payments/new                        4.83 kB         110 kB
├ ƒ /reports                             175 B           109 kB
...
ƒ Middleware                             83 kB
```

**Aviso aceitável**: a mensagem de atualização disponível do Prisma. Nada mais deve aparecer.

---

## Problemas conhecidos

### ⚠️ `Module not found: @node-rs/argon2-wasm32-wasi`

**Causa**: algum arquivo alcançado pelo `middleware.ts` importa `@/lib/auth`.

O middleware roda no **ambiente de borda**, onde binários nativos, `node:crypto` e
`AsyncLocalStorage` não existem. Importar `auth` arrasta Prisma e argon2 para lá.

**Solução**: o middleware deve importar `@/lib/auth.config`, nunca `@/lib/auth`. A divisão está
documentada no cabeçalho de `src/lib/auth.config.ts`.

> Este erro apareceu no **primeiro build do projeto**, com verificação de tipos e 582 testes já
> passando. É de ambiente de execução, não de tipo nem de lógica — nenhuma das duas verificações
> anteriores tinha como pegá-lo.

### `UnhandledSchemeError: node:crypto`

**Causa**: a mesma. `infra/correlation.ts` usa `node:crypto` e `node:async_hooks`, e chegava à
borda pela mesma cadeia de importação.

**Solução**: a mesma.

### Build falha por tipos ausentes de `@prisma/client`

**Causa**: `pnpm db:generate` não foi executado, ou o esquema mudou depois da última geração.

**Solução**: rodar `pnpm db:generate` e compilar de novo.

---

## Verificação completa antes de publicar

```bash
pnpm verify        # lint, typecheck, testes e auditoria de dependências
pnpm build
```

⚠️ `pnpm verify` **não inclui cobertura**. O portão de cobertura roda separado, em
`pnpm test:coverage`, e hoje **reprova** — ver DT-03 em `docs/divida-tecnica.md`.
