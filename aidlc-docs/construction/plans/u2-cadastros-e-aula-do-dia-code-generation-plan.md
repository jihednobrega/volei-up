# Plano de Code Generation — U2 Cadastros e Aula do Dia

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Unidade**: U2 — Cadastros e Aula do Dia
**Estágio**: CONSTRUCTION — Code Generation, Parte 1 (Planejamento)
**Criado em**: 2026-07-31T19:04:51Z

> **Fonte de verdade da geração.** A Parte 2 executa exatamente o que está aqui, na ordem
> definida, marcando `[x]` a cada passo concluído.

---

## 1. Contexto

### Histórias

| História | Título | Criticidade |
| -------- | ------ | :---------: |
| US-04 | Cadastrar e manter alunos | 🔴 |
| US-05 | Inativar aluno preservando histórico | ⚪ |
| US-07 | Cadastrar e manter turmas | 🔴 |
| US-08 | Definir a tabela de preços da turma | 🔴 |
| US-09 | Matricular aluno escolhendo os dias | 🔴 |
| US-10 | Ajustar o valor da matrícula | 🔴 |
| US-12 | Encerrar uma matrícula | ⚪ |
| US-13 | Consultar a lista da aula do dia | 🔴 |

**8 histórias · 6 críticas** — metade das histórias críticas do projeto.

### O que a U1 entregou e esta unidade consome

| Contrato | Uso na U2 |
| -------- | --------- |
| `requireOwner`, `requireTeacher` | Toda ação e página |
| `BranchScope` | Toda consulta operacional (INV-08) |
| `lib/db/teacher/` | **Recebe suas consultas reais aqui** |
| `Cents`, `sum`, `parseCents`, `formatBRL` | Tabela de preços e valor da matrícula |
| `Weekday`, `weekdayOf` | Dias da turma e da matrícula |
| `recordChangeEvent` | Auditoria de matrícula |
| `ActionResult`, `handleAction` | Contrato de retorno |

### Entidades criadas

`Student` · `Class` · `ClassDay` · `ClassPrice` · `Enrollment` · `EnrollmentDay`

### ⚠️ Marco de produção

Esta é a **primeira unidade a entrar em produção**. A migração desta unidade ainda é livre —
o banco de produção está vazio até a implantação. **A partir da implantação da U2, toda
alteração de esquema é migração de dados reais.**

---

## 2. Passos de execução

### Step 1 — Esquema e migração

- [x] Acrescentar as 6 entidades ao `prisma/schema.prisma`
- [x] `branchId` obrigatório em `Student`, `Class` e `Enrollment` (INV-08)
- [x] Chaves compostas em `ClassDay`, `ClassPrice` e `EnrollmentDay`
- [x] `nextAmount` e `nextAmountEffectiveFrom` em `Enrollment`
- [x] Índices da consulta central: `classId` + `active`, `weekday` + `enrollmentId`
- [x] Índice `dueDay` + `active`, antecipando a U4
- [x] Relações acrescentadas a `Branch` e `User`
- [ ] Migração versionada — *requer banco provisionado*

### Step 2 — Camada de domínio

- [x] `domain/cpf.ts` — `normalizeCpf`, `isValidCpf`, `formatCpf`, `maskCpf`
- [x] `domain/student.ts` — `ageOn`, `isMinor`, `requiresGuardian`, `checkGuardian`, `canBeDeleted`
- [x] `domain/class.ts` — `areValidClassDays`, `priceFor`, `priceTableCovers`, `missingPriceTiers`, `isValidPriceTier`, `isVisibleToAnyTeacher`
- [x] `domain/enrollment.ts` — `daysBelongToClass`, `trainsOnDay`, `suggestedAmount`, `amountInForce`, `nextEffectiveDate`, `hasPendingAmount`, `isInForceOn`, `findScheduleConflicts`
- [x] Nenhuma função lê o relógio ou acessa banco — verificado nos 4 módulos

### Step 3 — Testes do domínio

- [x] Exemplos de cada função — **48 exemplos** nos 4 módulos
- [x] **Propriedade**: CPF com dígito correto é aceito; alterar um dígito invalida
- [x] **Propriedade**: sequências repetidas são sempre recusadas
- [x] **Propriedade**: a exigência de responsável muda exatamente na virada dos 18 anos
- [x] **Propriedade**: `priceFor` devolve valor apenas para quantidades da tabela
- [x] **Propriedade**: `daysBelongToClass` é verdadeiro se e somente se todo dia está na turma
- [x] **Propriedade**: `amountInForce` nunca é negativo
- [x] **Propriedade**: `amountInForce` respeita a posição em relação à vigência, **inclusive no ponto exato da virada**
- [x] **Propriedade**: `trainsOnDay` reflete exatamente os dias da matrícula
- [x] **Propriedade**: a vigência é sempre o primeiro dia de um mês e posterior à alteração
- [x] Geradores com **virada exata dos 18 anos** e datas em cima da vigência (PBT-07)
- [x] **24 propriedades** no total
- [ ] Cobertura de 100% verificada — *requer execução dos testes*

### Step 4 — Resumo do domínio

- [x] `.../u2-cadastros-e-aula-do-dia/code/dominio-summary.md`

### Step 5 — Camada de repositório

- [x] `db/students.ts` — CRUD, busca, irmãos por CPF, inativação transacional
- [x] `db/classes.ts` — CRUD, dias, tabela de preços, contagem para a RN-68
- [x] `db/enrollments.ts` — CRUD, dias, `scheduleAmountChange` sem sobrescrever o corrente
- [x] **`db/teacher/index.ts` — consulta central implementada**, mais `teacherOwnsClass`
- [x] Toda consulta operacional recebe `BranchScope`
- [x] Consulta central em **uma única ida ao banco**, sem N+1
- [x] Projeção do professor mantida em `{ id, name }`

### Step 6 — Testes do repositório

- [x] **Contrato da consulta do professor** — `teacher/query-contract.test.ts`, 12 exemplos que inspecionam o que é **enviado** ao banco
- [x] Verificação de que a projeção contém exatamente os campos permitidos
- [x] Verificação de que não há `include`, que arrastaria a entidade inteira
- [x] Verificação de que a autorização está **dentro** do `where`
- [x] Verificação de consulta única, sem N+1
- [x] **Escopo de filial** — `db/branch-scope.test.ts`, 8 exemplos incluindo verificação estrutural sobre todas as consultas de leitura
- [x] Verificação de que a busca por identificador usa `findFirst` com filtro, nunca `findUnique`
- [ ] Testes de integração com dados reais — *dependem de banco; rodam em Build and Test*

> **Mudança de abordagem em relação à U1.** Na U1, a propriedade da projeção
> foi verificada sobre objetos construídos no teste. Aqui ela é verificada
> **sobre a consulta real**, interceptando o argumento enviado ao Prisma.
>
> A diferença é prática: um teste sobre o resultado só pegaria o vazamento com
> banco e dados. Interceptando a consulta, a violação aparece no momento em
> que alguém acrescenta um campo ao `select` — no portão de integração
> contínua, sem infraestrutura.

### Step 7 — Resumo do repositório

- [x] `.../code/repositorio-summary.md`

### Step 8 — Schemas e ações

- [x] `schemas/student.ts` — validação condicional de responsável via `superRefine`
- [x] `schemas/class.ts` — dias e tabela de preços, **sem validar proporcionalidade**
- [x] `schemas/enrollment.ts` — dias, valor, vencimento, datas, confirmação de conflito
- [x] `actions/students.ts` — 7 ações
- [x] `actions/classes.ts` — 7 ações, incluindo a verificação da RN-68
- [x] `actions/enrollments.ts` — 6 ações
- [x] Verificação de mesma filial entre aluno e turma (RN-102)
- [x] Detecção de conflito de horário: **avisa, não bloqueia** (RN-83)
- [x] Matrícula e dias em transação única

### Step 9 — Testes das ações

- [x] Validação de todas as entradas — `schemas/u2-schemas.test.ts`, 24 exemplos e 5 propriedades
- [x] Verificação de que a mensagem indica **qual** dado de responsável falta
- [x] Verificação de que a tabela de preços aceita valores não proporcionais
- [x] Verificação de que a confirmação de conflito vem falsa por padrão (RN-83)
- [ ] Cenários de erro das ações com banco — *dependem de banco; rodam em Build and Test*
- [ ] Teste ponta a ponta de que o conflito avisa sem bloquear — *idem*

> **Nota registrada nos testes**: `studentSchema` compara a data de nascimento
> com o momento corrente, o que o torna dependente do relógio. Os testes aqui
> usam datas bem longe da virada dos 18 anos; **a regra na virada exata é
> testada em `domain/student.test.ts`**, onde a data de referência é injetada —
> que é o lugar correto para verificá-la.

### Step 10 — Resumo das ações

- [x] `.../code/acoes-summary.md`

### Step 11 — Interface

- [x] `/students` — lista, busca, formulário com campos condicionais
- [x] `/classes` — lista e formulário
- [x] `/classes/[id]` — detalhe, tabela de preços, matrículas
- [x] **`/classes/[id]/[weekday]` — lista da aula do dia**
- [x] `WeekdayPicker` — exibe apenas os dias da turma
- [x] `AmountField` — sugestão, edição e **aviso de vigência**
- [x] `EnrollmentModal` — com confirmação de conflito
- [x] Tela inicial do professor passa a listar turmas reais
- [x] Estados vazios, incluindo o de turma sem professor
- [x] `data-testid` e acessibilidade

### Step 12 — Testes de interface

- [x] `WeekdayPicker` não exibe dia fora da turma — 6 exemplos e 1 propriedade
- [x] `AmountField` exibe o aviso de vigência ao alterar — 10 exemplos e 2 propriedades
- [x] `StudentForm` revela o responsável por idade — 8 exemplos
- [x] `EnrollmentModal` trata conflito como aviso — 11 exemplos
- [x] Lista da aula não exibe nenhum dado além do nome — coberto pela projeção em
      `db/teacher/query-contract.test.ts`, que é onde o dado é escolhido; a tela
      só pode exibir o que o tipo entrega
- [ ] End-to-end: matricular com 1 dia, conferir ausência no outro dia — *exige
      banco e navegador; roda em Build and Test com Playwright*

### Step 13 — Resumo da interface

- [x] `.../code/interface-summary.md`

### Step 14 — Documentação

- [x] Atualizar `README.md` com o estado da U2
- [x] Registrar em `docs/decisoes.md` as decisões novas desta unidade

---

## 3. Rastreabilidade

| História | Passos |
| -------- | ------ |
| US-04 | 1, 2, 3, 5, 8, 11 |
| US-05 | 5, 8, 11 |
| US-07 | 1, 2, 5, 8, 11 |
| US-08 | 1, 2, 3, 5, 8, 11 |
| US-09 | 1, 2, 3, 5, 8, 11, 12 |
| US-10 | 2, 3, 5, 8, 11 |
| US-12 | 5, 8, 11 |
| US-13 | 1, 5, 6, 11, 12 |

---

## 4. Escopo estimado

| Item | Quantidade |
| ---- | ---------- |
| Passos | 14 |
| Arquivos de aplicação | ~35 a 45 |
| Arquivos de teste | ~12 a 15 |
| Entidades novas | 6 |
| Rotas novas | 5 |
| Ações novas | ~14 |

---

## 5. Restrições herdadas

Além das nove restrições da U1, que permanecem em vigor:

| Restrição | Origem |
| --------- | ------ |
| Dias da matrícula são subconjunto dos dias da turma | INV-01, RN-73 |
| Matrícula e dias gravados em transação única | RN-73, INV-01 |
| Valor alterado **não** sobrescreve o corrente | RN-86 |
| Valor em vigor é derivado, nunca promovido por rotina | RN-87 |
| Consulta do professor devolve apenas `{ id, name }` | INV-06 |
| Autorização do professor é filtro **dentro** da consulta | INV-06 |
| Aluno e turma da matrícula na mesma filial | RN-102 |
| Conflito de horário avisa, não bloqueia | RN-83 |

---

## 6. Nota sobre testes que dependem de banco

Mesma situação da U1: testes de integração e a propriedade de escopo por filial exigem banco
provisionado e rodam na fase de Build and Test.

**A diferença nesta unidade**: a consulta central (US-13) é a mais crítica do sistema e sua
correção só é integralmente verificável com dados. A propriedade da projeção do professor,
essa sim, é verificável agora — e será, aplicando `findProjectionViolations` ao retorno real da
consulta.
