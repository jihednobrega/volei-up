# Sistema de Gestão — Escola de Vôlei UP

Sistema web para controle de alunos, turmas, matrículas e financeiro de uma escola de vôlei.

**Mobile-first**: o celular é o dispositivo principal, não o alternativo. O dono opera em pé,
na quadra, em sessões de segundos.

---

## Estado atual

| Unidade | Conteúdo | Situação |
| ------- | -------- | -------- |
| U1 Fundação e acesso | Autenticação, papéis, unidades, auditoria | ✅ Verificada |
| U2 Cadastros e aula do dia | Alunos, turmas, matrículas, lista da aula | ✅ Verificada |
| U3 Financeiro | Pagamentos, despesas, resultado do mês | ✅ Verificada |
| U4 Cobrança e relatórios | Vencimentos, aviso, relatórios, inadimplência | ✅ Verificada |

**As quatro unidades estão escritas.** Falta o estágio de Build and Test, que exige banco
provisionado.

**Estado da verificação** — executada em 03/08/2026:

```
typecheck        limpo
tests            582 passando, 39 arquivos
lint             limpo
prisma           esquema válido
cobertura        domínio 100% · global 37,3% (abaixo da meta)
```

> ⚠️ **Duas lacunas conhecidas e medidas**, registradas em
> [docs/divida-tecnica.md](docs/divida-tecnica.md):
>
> - a camada de ações não tem teste algum (DT-01) — é a maior lacuna de risco hoje
> - o portão de cobertura do CI está vermelho por causa disso (DT-03)
>
> `pnpm verify` passa; o CI reprova só no passo de cobertura.

> ⚠️ Falta também o que exige **banco provisionado**: migrações versionadas, testes de integração
> e os cenários ponta a ponta do Playwright. Rodam no estágio **Build and Test** (DT-04).

### O que cada unidade entrega

**U2** — cadastro de alunos com responsável exigido por idade, turmas com dias e tabela de
preços, matrícula restrita aos dias da turma, e a **lista de chamada por dia da semana**, que era
a urgência número um do cliente.

**U3** — lançamento de pagamento em três toques pelo celular, situação de cada mês derivada
(paga, parcial, em aberto), estorno com motivo, taxa de matrícula separada, despesas por
categoria e o resultado do mês.

**U4** — vencimentos do dia na tela inicial, aviso por WhatsApp com texto escrito pelo dono,
receita por turma, inadimplência por mês e contagem de isentos.

> ⚠️ **O texto padrão da cobrança precisa passar pelo cliente antes da entrega.** Ele é editável
> na tela `/settings/billing-message`, mas a primeira mensagem que sair do sistema sairá com ele,
> em nome da escola.

---

## Tecnologia

| Camada | Escolha |
| ------ | ------- |
| Framework | Next.js 15, App Router |
| Linguagem | TypeScript, modo estrito |
| Interface | Tailwind CSS 4 |
| Banco | PostgreSQL (Neon), via Prisma |
| Autenticação | Auth.js |
| Testes | Vitest, fast-check, Testing Library, Playwright |
| Hospedagem | Vercel |

**Idioma**: código e nomes de arquivo em inglês; **interface integralmente em português**.
Glossário de domínio em [docs/tech-env.md](docs/tech-env.md), seção 9.

---

## Começando

### Pré-requisitos

- Node.js 22 ou superior
- pnpm 9 (`corepack enable`)
- Um banco PostgreSQL — local ou um ramo gratuito no Neon

### Instalação

```bash
pnpm install
cp .env.example .env.local
# preencha .env.local com os valores reais
pnpm db:migrate
pnpm db:seed
pnpm dev
```

A semente cria a filial padrão e o primeiro usuário administrador, a partir das variáveis
`SEED_*`.

---

## Comandos

| Comando | O que faz |
| ------- | --------- |
| `pnpm dev` | Servidor de desenvolvimento |
| `pnpm verify` | **Roda os quatro portões**: lint, tipos, testes e auditoria |
| `pnpm test` | Testes unitários e de propriedade |
| `pnpm test:coverage` | Idem, com relatório de cobertura |
| `pnpm test:e2e` | Testes end-to-end (requer banco com massa) |
| `pnpm db:migrate` | Cria e aplica migração |
| `pnpm db:studio` | Interface visual do banco |
| `pnpm sbom` | Gera o inventário de software |

Antes de abrir uma alteração, rode `pnpm verify`.

---

## Arquitetura

```text
APRESENTACAO    src/app, src/components      renderiza; sem regra, sem banco
     |
ORQUESTRACAO    src/lib/actions              autoriza, valida, coordena, audita
     |
     +----------------+
     |                |
DOMINIO          DADOS
src/lib/domain   src/lib/db                  dominio: puro, sem E/S
                                             dados: unica fronteira com Prisma
```

**A regra que sustenta o desenho**: o domínio não conhece o banco, e o banco não conhece regra
de negócio. Só a orquestração enxerga os dois lados.

Isso é verificado por lint: importar `PrismaClient` fora de `src/lib/db/` é erro, não questão
de estilo.

---

## Invariantes

Regras que o código não pode violar. Detalhadas em
[aidlc-docs/inception/requirements/requirements.md](aidlc-docs/inception/requirements/requirements.md).

| # | Invariante |
| - | ---------- |
| INV-01 | Matrícula é `aluno × turma × dias`. A lista de chamada deriva de turma + dia |
| INV-02 | O valor mensal pertence à matrícula, não ao aluno nem à turma |
| INV-03 | O dia de vencimento pertence à matrícula |
| INV-04 | Dinheiro é inteiro em centavos, em todas as camadas |
| INV-05 | Datas resolvidas no fuso `America/Sao_Paulo` |
| INV-06 | Professor enxerga apenas nome do aluno e turma |
| INV-07 | O sistema é fonte de verdade a partir da data de corte |
| INV-08 | Todo dado operacional pertence a exatamente uma unidade |

### Como os invariantes são protegidos

Não por convenção. Por construção:

- **INV-04** — não existe função que converta centavos em decimal. `parseFloat` e `toFixed` são
  erro de lint.
- **INV-05** — nenhuma função de domínio lê o relógio; a data é sempre parâmetro.
- **INV-06** — o professor alcança um conjunto fechado de consultas com projeção fixa. O dado
  protegido nunca sai do banco.
- **INV-08** — `BranchScope` não tem construtor público. Uma consulta operacional sem escopo
  não compila.

---

## Testes

| Tipo | Onde | Meta |
| ---- | ---- | ---- |
| Unitário | Junto ao código | 70% geral |
| **Domínio** | `src/lib/domain` | **100%** — é onde vive toda a regra de negócio |
| Propriedade | Junto ao código | Cálculo monetário, datas, escopo, auditoria |
| Componente | Junto ao componente | Componentes com lógica |
| End-to-end | `tests/e2e` | Fluxos críticos, em celular e desktop |

Alguns testes protegem **decisões**, não comportamento — por exemplo, o que verifica que
`src/lib/infra/retry.ts` exporta apenas `retryRead`. Se alguém acrescentar uma versão genérica,
o teste falha e a decisão volta à discussão em vez de passar despercebida.

Outros da mesma natureza, acrescentados na U2:

| Teste | Decisão que ele trava |
| ----- | --------------------- |
| `WeekdayPicker.test.tsx` | Dia fora da turma **não está no DOM** — não basta desabilitar |
| `EnrollmentModal.test.tsx` | Conflito de horário **avisa**, nunca bloqueia (RN-83) |
| `AmountField.test.tsx` | Entrada irreconhecível **nunca** vira `R$ 0,00` |
| `finance-contract.test.ts` | `cutoff.ts` só lê; `payments.ts` não exclui (RN-134, RN-120) |
| `PaymentLauncher.test.tsx` | Sem seletor de matrícula quando há uma só |
| `StudentProfile.test.tsx` | Mês parcial mostra o valor, não a palavra "parcial" |

---

## Documentação

| Documento | Conteúdo |
| --------- | -------- |
| [docs/vision.md](docs/vision.md) | O que o sistema é e por quê |
| [docs/tech-env.md](docs/tech-env.md) | Restrições técnicas e glossário |
| [docs/operacao.md](docs/operacao.md) | Provisionamento e implantação |
| [docs/decisoes.md](docs/decisoes.md) | Decisões de arquitetura e suas razões |
| [docs/divida-tecnica.md](docs/divida-tecnica.md) | O que foi adiado, com tamanho e consequência |
| [aidlc-docs/](aidlc-docs/) | Requisitos, histórias e design completos |

---

## Privacidade

O sistema armazena dados pessoais, **inclusive de menores de idade**, e CPF de responsáveis.

- A escola é a **controladora** dos dados; o desenvolvedor é operador
- O consentimento do responsável é registrado no ato da matrícula
- O professor acessa apenas nome do aluno e turma
- Senha, CPF, telefone e segredo de segundo fator **nunca** aparecem em registro de log ou de
  auditoria

Antes de acrescentar qualquer campo ao cadastro de aluno, leia
`src/lib/db/teacher/index.ts` — o cabeçalho explica por que a restrição é uma lista de
permissão.
