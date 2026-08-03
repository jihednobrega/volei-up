# Resumo da Interface — U2

**Estágio**: CONSTRUCTION — Code Generation, Steps 11, 12 e 13
**Gerado em**: 2026-08-01T00:00:00Z

---

## Arquivos

| Arquivo | Papel |
| ------- | ----- |
| `src/lib/weekday-labels.ts` | Rótulos e trechos de rota dos dias |
| `src/components/ui/WeekdayPicker.tsx` | Seleção de dias |
| `src/components/ui/AmountField.tsx` | Entrada de valor monetário |
| `src/components/app/StudentForm.tsx` | Formulário de aluno |
| `src/components/app/StudentManagement.tsx` | Lista, busca e ações de aluno |
| `src/components/app/EnrollmentModal.tsx` | Matrícula |
| `src/components/app/ClassManagement.tsx` | Lista e cadastro de turmas |
| `src/components/app/ClassDetailView.tsx` | Detalhe, preços e matriculados |
| `src/app/(app)/students/page.tsx` | Rota de alunos |
| `src/app/(app)/classes/page.tsx` | Rota de turmas |
| `src/app/(app)/classes/[id]/page.tsx` | Rota de detalhe |
| `src/app/(app)/classes/[id]/[weekday]/page.tsx` | **Lista da aula do dia** |

Alterados: `RoleNavigation.tsx`, `TeacherPanel.tsx`, `app/(app)/page.tsx`,
`actions/students.ts` (nova `getStudentAction`), `actions/enrollments.ts` (tipo do aviso),
`vitest.setup.ts`.

---

## A tela que justifica a unidade

`/classes/[id]/[weekday]` — a lista de chamada. O cabeçalho do arquivo registra que a **ausência
de recursos é intencional**: sem busca, sem filtro, sem ação, sem ordenação configurável.

O professor abre isso em pé, na quadra, com pressa, antes do treino. Cada elemento a mais é algo
para interpretar naquele momento.

O comentário termina com uma instrução ao próximo desenvolvedor:

> *"Se um dia parecer que falta algo aqui, releia este parágrafo antes de acrescentar."*

### Dois toques, não três

O `TeacherPanel` leva **direto à lista daquele dia**, não à turma. A tela inicial já sabe que dia
é hoje, então o professor não escolhe. A meta do RNF-29 era três toques.

### Acesso alheio dá 404, não lista vazia

`teacherOwnsClass` → `notFound()`. Uma lista vazia pareceria "turma sem alunos hoje" e confundiria
o professor. Segurança e clareza apontando para o mesmo lado (RN-97).

---

## A decisão de desenho que se repete em toda a unidade

**Impossibilitar em vez de proibir.**

| Componente | O que não existe na tela | Erro eliminado |
| ---------- | ----------------------- | -------------- |
| `WeekdayPicker` | Dias que a turma não oferece | Matricular em dia inexistente (INV-01) |
| `StudentForm` | Campos de responsável para adulto | Preencher dado desnecessário |
| `EnrollmentModal` | Dias, antes de a turma ser escolhida | Escolher dia sem contexto |

Em nenhum dos três o elemento aparece desabilitado. Um controle desabilitado continua no HTML,
continua sendo anunciado por leitor de tela e comunica *"existe, mas você não pode"* — o que
convida a procurar como habilitar.

---

## O campo de valor mostra o que entendeu

`AmountField` exibe abaixo do campo o valor já interpretado. Quem digita `18000` pensando em cento
e oitenta vê **R$ 18.000,00** antes de salvar, não no relatório do fim do mês.

Entrada irreconhecível vira a frase *"Não entendi este valor"* — **nunca zero**. Zero é isenção
legítima no sistema; convertê-lo silenciosamente registraria uma isenção que ninguém pediu.

### Uma restrição do projeto respeitada aqui

O ESLint bloqueia `toFixed` (INV-04). A montagem do texto do campo usa aritmética inteira:

```typescript
const whole = Math.trunc(value / 100)
const fraction = String(Math.abs(value % 100)).padStart(2, '0')
```

---

## O aviso de vigência, em palavras do dono

Ao alterar o valor de uma matrícula:

> *"O novo valor passa a valer em 1º de abril. O mês atual continua com o valor vigente."*

É a frase que ele repete ao responsável (RN-86, RN-91). Sem ela, ele altera esperando cobrar hoje
e a cobrança do mês corrente sai com o valor antigo.

No detalhe da turma, o valor exibido vem de `amountInForce` — **derivado**, nunca lido direto de
`monthlyAmount`. A leitura direta acertaria quase sempre e erraria exatamente na virada do mês,
que é quando o dono confere.

---

## A busca de alunos filtra no aparelho

Sem ida ao servidor por tecla digitada. A escola tem dezenas de alunos, e o 4G da quadra é
instável. `searchStudentsAction` já existe para quando a lista pesar — a troca é de uma linha.

---

## Testes

| Arquivo | Exemplos | Propriedades |
| ------- | -------: | -----------: |
| `ui/WeekdayPicker.test.tsx` | 6 | 1 |
| `ui/AmountField.test.tsx` | 10 | 2 |
| `app/StudentForm.test.tsx` | 8 | — |
| `app/EnrollmentModal.test.tsx` | 11 | — |
| **Total da interface** | **35** | **3** |

Somado ao restante da U2 — domínio (48 e 24), repositório (20) e schemas (24 e 5) — a unidade
fecha em **127 exemplos e 32 propriedades**.

### As verificações que travam decisões

| Verificação | O que impede |
| ----------- | ------------ |
| Dia fora da turma **não está no DOM** | Uma revisão futura trocar ausência por desabilitado |
| Conflito chega como aviso, com caminho para seguir | Alguém "corrigir" a RN-83 e passar a bloquear |
| Reenvio de conflito carrega os mesmos dados | Um segundo formulário a preencher |
| `confirmScheduleConflict` falso por padrão | Um formulário pular o aviso |
| Entrada inválida não vira `R$ 0,00` | Erro de digitação virar isenção |
| Data de nascimento não recua um dia | Interpretação em fuso local |

---

## Um complemento de ambiente registrado

`vitest.setup.ts` ganhou `showModal` e `close` para `HTMLDialogElement`. O jsdom não os implementa,
e sem isso **todo teste de modal falharia por falta do ambiente** — cuja leitura apressada seria
"o componente está errado".

O comentário no arquivo delimita o alcance: simula abertura e fechamento apenas. Prisão de foco
continua sendo do navegador e é verificada no Playwright.

---

## O que não está coberto

| Item | Motivo |
| ---- | ------ |
| Ponta a ponta da matrícula com 1 dia | Exige banco e navegador — Build and Test |
| Páginas de servidor (`page.tsx`) | Consultam banco e sessão — Playwright |
| Comportamento de foco do modal | Responsabilidade do navegador |

---

## ⚠️ Estado de verificação

**Nada nesta unidade foi compilado nem executado.** As dependências ainda não estão instaladas
(`node_modules` ausente), então não houve `tsc --noEmit`, `eslint` nem `vitest`.

A primeira execução acontece no estágio **Build and Test**, e é esperado que ela encontre ajustes —
principalmente de tipos, dado o `exactOptionalPropertyTypes` e o `noUncheckedIndexedAccess` do
`tsconfig.json`.
