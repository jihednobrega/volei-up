# Technical Environment — Sistema de Gestão da Escola de Vôlei UP

> Documento de entrada para o workflow AI-DLC.
> Define o que é obrigatório, o que é permitido e o que é proibido.
> Última atualização: 2026-07-31 (revisão 2 — após contexto do cliente)

---

## 1. Invariantes do domínio

> Regras que o design **não pode** violar. Se alguma decisão técnica conflitar com estas, a decisão está errada.

1. **Matrícula é `aluno × turma × dia da semana`.** Um aluno matriculado numa turma treina em um ou mais dias específicos. A lista de chamada é sempre derivada de *turma + dia*, nunca de turma sozinha.
2. **O valor da mensalidade pertence à matrícula, não ao aluno nem à turma.** Dois alunos da mesma turma pagam valores diferentes conforme treinem 1x ou 2x por semana. Guardar o preço no aluno ou na turma produz relatório por turma incorreto.
3. **Dinheiro é inteiro em centavos.** Nenhum valor monetário em `float`/`number` decimal, em nenhuma camada. Formatação para real só na renderização.
4. **Fuso horário é `America/Sao_Paulo`.** "Vence hoje" e "aula de hoje" dependem disso. Datas persistidas em UTC, interpretadas no fuso da escola. O vencimento é **dia fixo por aluno**, definido na matrícula.
5. **Professor enxerga apenas nome e turma.** Nada de valores, telefones, CPF, data de nascimento ou dados do responsável. É uma *allow list* — o padrão é negar, e só nome e turma são liberados. Aplicada no servidor, na própria query, não escondida na interface.
6. **O celular é o dispositivo principal.** Toda tela nasce mobile e se adapta ao desktop, nunca o contrário.

---

## 2. Linguagens

| Categoria | Tecnologia | Versão | Observação |
| --------- | ---------- | ------ | ---------- |
| Obrigatória | TypeScript | 5.x | `strict: true`. `any` só com comentário justificando |
| Obrigatória | SQL (PostgreSQL) | 16+ | Via ORM; SQL cru apenas quando o ORM não resolver |
| Permitida | CSS | — | Somente via Tailwind |
| Proibida | JavaScript sem tipos | — | Nenhum `.js`/`.jsx` em `src/` |

---

## 3. Frameworks e bibliotecas

### Obrigatórias

| Biblioteca | Versão | Papel |
| ---------- | ------ | ----- |
| Next.js | 15+ (**App Router**) | Framework full-stack |
| React | 19+ | UI |
| Tailwind CSS | 4.x | Estilização |
| shadcn/ui | atual | Componentes de interface |
| Zod | 3.x+ | Validação — obrigatória em toda entrada do usuário |
| React Hook Form | 7.x | Formulários |
| Prisma | 5.x+ | ORM e migrations |
| Auth.js (NextAuth) | 5.x | Autenticação e sessão |
| pnpm | 9+ | Gerenciador de pacotes |

### Preferidas

| Biblioteca | Papel | Alternativa aceita |
| ---------- | ----- | ------------------ |
| `date-fns` + `date-fns-tz` | Datas, dias da semana e fuso | `Intl` nativo |
| `lucide-react` | Ícones | Heroicons |

### Proibidas

| Proibido | Motivo | Usar no lugar |
| -------- | ------ | ------------- |
| Chakra UI, MUI, Bootstrap | Conflitam com Tailwind e inflam o bundle | Tailwind + shadcn/ui |
| Pages Router (`pages/`) | Geração anterior do Next | App Router (`app/`) |
| Redux, MobX, Zustand | Estado global desnecessário nesta escala | Server Components + `useState` local |
| `float`/`number` decimal para dinheiro | Erro de arredondamento em valores financeiros | Inteiro em centavos |
| `moment.js` | Abandonado e pesado | `date-fns` |
| `axios` | Desnecessário no Next | `fetch` nativo / Server Actions |
| Gateway de pagamento | Fora do escopo do MVP | Registro manual |
| WhatsApp Business API | Fora do escopo do MVP | Link `wa.me` |
| `dangerouslySetInnerHTML` | Risco de XSS | Renderização normal |

---

## 4. Infraestrutura

| Serviço | Escolha | Restrição |
| ------- | ------- | --------- |
| Hospedagem | Vercel | **Plano Pro obrigatório** — o plano Hobby veda uso comercial, e este é um sistema de cliente |
| Banco | PostgreSQL gerenciado (Supabase ou Neon) | **Plano pago obrigatório** — backup automático e retenção não existem no gratuito, e o sistema guarda o financeiro da escola |
| Autenticação | Auth.js com credenciais | Sem cadastro público. Usuários criados pelo dono |
| Domínio | A definir | Ver questão em aberto nº 2 do Vision |

Sem serviço com cobrança por uso sem teto definido.

---

## 5. Arquitetura e padrões

- **Renderização:** Server Components por padrão. `"use client"` só com interatividade real.
- **Mutações:** Server Actions com validação Zod **e verificação de papel** no servidor.
- **Autorização:** `requireDono()` / `requireUsuario()` no início de toda action e query sensível. Middleware protege as rotas, mas não substitui a checagem por operação.
- **Dados:** acesso ao Prisma somente em `src/lib/db/`. Componentes nunca falam com o ORM.
- **Mobile-first:** o fluxo de lançar pagamento é o caminho mais curto do produto — meta de 3 toques a partir da home.

### Estrutura de pastas

```text
src/
├── app/
│   ├── (app)/                   # autenticado
│   │   ├── layout.tsx           # navegação mobile
│   │   ├── page.tsx             # home: vencimentos de hoje + atalhos
│   │   ├── alunos/
│   │   ├── turmas/
│   │   │   └── [id]/[dia]/      # lista da aula do dia
│   │   ├── pagamentos/
│   │   ├── despesas/
│   │   └── relatorios/
│   ├── login/
│   └── layout.tsx
├── components/
│   ├── ui/                      # shadcn/ui
│   └── app/
├── lib/
│   ├── db/                      # queries
│   ├── actions/                 # Server Actions
│   ├── schemas/                 # Zod
│   ├── auth.ts
│   └── dinheiro.ts
└── types/
prisma/
└── schema.prisma
```

---

## 6. Segurança e LGPD

| Tema | Regra |
| ---- | ----- |
| Autenticação | Cookie `httpOnly`, `secure`, `sameSite=lax`. Senha com hash argon2/bcrypt |
| Autorização | Dois papéis: `DONO` e `PROFESSOR`. Verificação no servidor em toda operação |
| **Escopo do professor** | *Allow list*: apenas `nome` do aluno e `turma`. Toda query do professor usa `select` explícito — nunca `findMany` sem projeção, nunca `include` que arraste dado sensível. Requisito literal do cliente |
| **CPF e telefone** | Nunca expostos ao professor. Nunca em URL, log ou resposta de API. Exibidos apenas ao dono, CPF mascarado por padrão |
| **Dados de menores** | Coletar o mínimo. Consentimento do responsável registrado na matrícula. Política de retenção definida |
| Validação | Zod em 100% das entradas, no servidor |
| Secrets | Só em variáveis de ambiente. `.env.local` no `.gitignore` |
| Cabeçalhos | CSP, `X-Frame-Options`, HSTS no `next.config` |
| Auditoria | Registrar autor e data em lançamento financeiro e alteração de matrícula |

---

## 7. Testes

| Tipo | Ferramenta | Alvo |
| ---- | ---------- | ---- |
| Unitário | Vitest | **Obrigatório** em cálculo financeiro e derivação da lista por dia. Cobertura mínima 70% |
| Componente | Testing Library | Componentes com lógica |
| E2E | Playwright | Login, cadastro de aluno menor, matrícula em 2 dias, lista da aula do dia, lançamento de pagamento, relatório por turma |
| **Autorização** | Vitest | **Obrigatório:** teste que falha se qualquer resposta destinada ao professor contiver telefone, CPF, nascimento, responsável ou valor. É a garantia automatizada da exigência de LGPD do cliente |
| Lint/format | ESLint + Prettier | Bloqueia commit |
| Tipos | `tsc --noEmit` | Bloqueia build |

**Portão de CI:** lint + tipos + testes unitários antes de qualquer merge.

---

## 8. Padrões de código canônicos

> Gerar código seguindo estes padrões, não inventar outros.

### Dinheiro (`src/lib/dinheiro.ts`)

```typescript
/** Valores monetários trafegam sempre como inteiro em centavos. */
export type Centavos = number

export function formatarBRL(centavos: Centavos): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(centavos / 100)
}

export function somar(valores: Centavos[]): Centavos {
  return valores.reduce((total, valor) => total + valor, 0)
}
```

### Schema com regra condicional (`src/lib/schemas/aluno.ts`)

```typescript
import { z } from 'zod'

const responsavelSchema = z.object({
  responsavelNome: z.string().min(3, 'Informe o nome do responsável'),
  responsavelTelefone: z.string().regex(/^\d{10,11}$/, 'Telefone inválido'),
  responsavelCpf: z.string().regex(/^\d{11}$/, 'CPF deve ter 11 dígitos'),
})

export const alunoSchema = z
  .object({
    nome: z.string().min(3, 'Informe o nome completo'),
    dataNascimento: z.coerce.date(),
    telefone: z.string().optional(),
  })
  .and(responsavelSchema.partial())
  .superRefine((dados, ctx) => {
    if (!ehMenorDeIdade(dados.dataNascimento)) return

    const r = responsavelSchema.safeParse(dados)
    if (!r.success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Aluno menor de 18 anos exige nome, contato e CPF do responsável',
      })
    }
  })

export type AlunoInput = z.infer<typeof alunoSchema>
```

### Query central — lista da aula do dia (`src/lib/db/turmas.ts`)

```typescript
import { prisma } from '@/lib/db/client'
import type { DiaSemana } from '@prisma/client'

/**
 * A lista é derivada de turma + dia, nunca da turma sozinha:
 * um aluno matriculado só na terça não aparece na lista de quinta.
 */
export function listarAlunosDaAula(turmaId: string, dia: DiaSemana) {
  return prisma.aluno.findMany({
    where: {
      matriculas: {
        some: {
          turmaId,
          ativa: true,
          dias: { some: { dia } },
        },
      },
    },
    // Allow list: o professor recebe apenas nome. Nunca telefone, CPF,
    // nascimento, responsável ou qualquer dado financeiro.
    select: { id: true, nome: true },
    orderBy: { nome: 'asc' },
  })
}
```

### Server Action com verificação de papel (`src/lib/actions/pagamento.ts`)

```typescript
'use server'

import { revalidatePath } from 'next/cache'
import { requireDono } from '@/lib/auth'
import { pagamentoSchema } from '@/lib/schemas/pagamento'
import { registrarPagamento } from '@/lib/db/pagamentos'

type ActionResult = { ok: true } | { ok: false; erro: string }

export async function lancarPagamento(formData: FormData): Promise<ActionResult> {
  const usuario = await requireDono() // professor nunca chega aqui

  const parsed = pagamentoSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { ok: false, erro: parsed.error.issues[0].message }
  }

  await registrarPagamento({ ...parsed.data, registradoPor: usuario.id })
  revalidatePath('/pagamentos')
  return { ok: true }
}
```

### Teste (`src/lib/dinheiro.test.ts`)

```typescript
import { describe, expect, it } from 'vitest'
import { formatarBRL, somar } from './dinheiro'

describe('dinheiro', () => {
  it('soma sem erro de ponto flutuante', () => {
    // 0.1 + 0.2 em float daria 0.30000000000000004
    expect(somar([10, 20])).toBe(30)
  })

  it('formata centavos como real', () => {
    expect(formatarBRL(15000)).toBe('R$ 150,00')
  })
})
```

---

## 9. Convenções

- **Código e nomes de arquivo integralmente em inglês** — identificadores, tipos, funções, modelos e caminhos. *(Revisado em 31/07/2026: a versão anterior previa domínio em português. Substituída por decisão do desenvolvedor antes do início da geração de código.)*
- **A interface permanece integralmente em português do Brasil** (RNF-49), incluindo rótulos, textos e mensagens de erro. A separação é deliberada: o código fala inglês, o usuário lê português.

### Glossário de domínio

| Português | Inglês | Observação |
| --------- | ------ | ---------- |
| Aluno | `Student` | — |
| Responsável | `Guardian` | — |
| Turma | `Class` | `Class` maiúsculo é identificador válido; `class` reservado não conflita |
| Dia da turma | `ClassDay` | — |
| Tabela de preços | `ClassPrice` | Preço por quantidade de dias |
| Matrícula | `Enrollment` | Entidade central |
| Dia da matrícula | `EnrollmentDay` | — |
| Pagamento | `Payment` | — |
| Despesa | `Expense` | — |
| Categoria de despesa | `ExpenseCategory` | — |
| **Unidade / filial** | **`Branch`** | Escolhido em vez de `Unit` para não colidir com "unit of work" do processo |
| Vínculo usuário-unidade | `UserBranch` | — |
| Escopo de unidade | `BranchScope` | Tipo sem construtor público |
| Usuário | `User` | — |
| Papel | `Role` — `OWNER`, `TEACHER` | — |
| Registro de auditoria | `AuditLog` | — |
| Tentativa de acesso | `LoginAttempt` | — |
| Centavos | `Cents` | — |
| Dia da semana | `Weekday` | — |
| Mês de referência | `ReferenceMonth` | — |
| Guardas | `requireUser`, `requireOwner`, `requireTeacher` | — |
- Componentes em `PascalCase`, utilitários em `camelCase`, rotas em `kebab-case`.
- Conventional commits (`feat:`, `fix:`, `chore:`).
- Acessibilidade: contraste AA, alvos de toque ≥ 44px, `label` em todo campo.
- Interface em português do Brasil, incluindo mensagens de erro.

---

## 10. Identidade visual

Logo e cores da marca foram fornecidos pelo cliente e são **restrição, não sugestão**:
viram design tokens no `tailwind.config`.

> **Pendente:** registrar os hexadecimais exatos e a fonte institucional.

---

## 11. Decisões em aberto

1. **Supabase vs. Neon + Auth.js** — Supabase reduz peças; Neon dá mais controle. Recomendação: Supabase.
2. **Prisma vs. Drizzle** — Prisma escolhido por legibilidade e manutenção futura por terceiros. Reversível antes da modelagem.
3. **PWA instalável** — pode aumentar muito a adoção no celular do dono, a custo baixo. Avaliar na Construction.
4. Importação de dados por planilha, a depender do formato atual dos cadastros.
