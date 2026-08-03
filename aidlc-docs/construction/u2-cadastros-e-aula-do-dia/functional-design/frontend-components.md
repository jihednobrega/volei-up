# Componentes de Interface — U2 Cadastros e Aula do Dia

**Estágio**: CONSTRUCTION — Functional Design (U2)
**Gerado em**: 2026-07-31T19:04:51Z

---

## 1. Rotas

| Rota | Papel | História |
| ---- | ----- | -------- |
| `/students` | `OWNER` | US-04, US-05 |
| `/students/[id]` | `OWNER` | US-04 |
| `/classes` | `OWNER` | US-07, US-08 |
| `/classes/[id]` | `OWNER` | US-07, US-08, US-09 |
| `/classes/[id]/[weekday]` | `TEACHER` e `OWNER` | **US-13** |

---

## 2. Hierarquia

```text
(app)/
├── students/
│   ├── page.tsx -> StudentsPage          servidor
│   │   ├── StudentSearch                 cliente
│   │   └── StudentList                   servidor
│   └── [id]/page.tsx -> StudentDetail     servidor
│       ├── StudentForm                   cliente
│       └── EnrollmentList                servidor
│
├── classes/
│   ├── page.tsx -> ClassesPage           servidor
│   └── [id]/
│       ├── page.tsx -> ClassDetail        servidor
│       │   ├── ClassForm                 cliente
│       │   ├── PriceTable                cliente
│       │   └── ClassEnrollmentList       servidor
│       └── [weekday]/
│           └── page.tsx -> AttendanceList servidor   ⚠️ tela do professor
│
└── componentes compartilhados
    ├── EnrollmentModal                   cliente
    ├── WeekdayPicker                     cliente
    └── AmountField                       cliente
```

---

## 3. A tela mais importante — `AttendanceList`

**US-13, meta de três toques (RNF-29).**

```text
Tela inicial -> [toque 1] turma -> [toque 2] confirma o dia -> LISTA
```

Na verdade, dois toques quando a turma tem aula hoje: a tela inicial do professor já lista as
turmas do dia, e cada uma leva direto à lista daquele dia.

### Características

| Aspecto | Definição |
| ------- | --------- |
| Componente | **De servidor**. Sem interatividade — o professor abre, olha e guarda o telefone |
| Dados | `TeacherStudentView[]` — exclusivamente `{ id, name }` |
| Ordenação | Alfabética |
| Tipografia | Nomes em corpo grande, alto contraste — leitura rápida, em pé, sob sol |
| Estado vazio | "Nenhum aluno nesta turma hoje" |
| Sem busca, sem filtro, sem ação | A tela responde a uma única pergunta |

> **A ausência de recursos é intencional.** Cada elemento a mais é algo a interpretar em pé,
> com pressa, antes do treino. A tela responde "quem é da minha aula de hoje" e nada além.

---

## 4. `WeekdayPicker` — seleção de dias

Usado na matrícula. É onde o INV-01 se manifesta na interface.

| Aspecto | Definição |
| ------- | --------- |
| Propriedades | `availableDays` (dias da turma), `value`, `onChange` |
| Apresentação | Um botão alternável por dia **disponível na turma** |
| Dias fora da turma | **Não são exibidos** — não dá para escolher o que não existe |
| Alvo de toque | Mínimo de 44px, espaçados para uso com o polegar |
| Retorno | Ao alterar, informa a nova quantidade para recalcular o preço |
| Estado inválido | Nenhum dia selecionado desabilita o envio, com mensagem |

Não exibir os dias indisponíveis elimina uma classe inteira de erro: o dono não tem como
escolher quinta numa turma que só funciona terça.

---

## 5. `AmountField` — valor da matrícula

| Aspecto | Definição |
| ------- | --------- |
| Sugestão | Preenchido com o valor da tabela ao mudar os dias |
| Edição | Livre, para desconto e bolsa (RN-77) |
| Entrada | Aceita `1.234,56`, `1234,56` e `1234.56` |
| Zero | Aceito, exibindo "Isento" ao lado |
| Negativo | Recusado |
| **Aviso de vigência** | Ao alterar valor de matrícula existente, exibe: *"O novo valor passa a valer em 1º de [mês]"* |

O aviso de vigência é a materialização da RN-91. Sem ele, o dono altera o valor e espera que a
cobrança do mês mude — e não vai entender por que não mudou.

---

## 6. `StudentForm` — cadastro de aluno

| Aspecto | Definição |
| ------- | --------- |
| Campos condicionais | Os dados de responsável **aparecem** ao informar data de nascimento de menor |
| CPF | Máscara na digitação; apenas dígitos no envio |
| Erro de CPF | "CPF inválido. Confira os números." |
| Aluno que fez 18 | Os dados do responsável permanecem visíveis e editáveis (RN-60) |

A revelação condicional evita pedir dados de responsável a um adulto — e evita a tela parecer
longa demais logo de início.

---

## 7. `EnrollmentModal` — matrícula

Reúne turma, dias, valor e vencimento numa única operação.

```text
1. Escolher a turma          -> carrega dias e tabela de precos
2. WeekdayPicker             -> dias disponiveis daquela turma
3. AmountField               -> sugerido pela quantidade, editavel
4. Dia de vencimento         -> 1 a 31
5. Data de inicio            -> padrao hoje, editavel                (Q6=B)
6. Confirmar
```

### Conflito de horário

```text
Confirmar
   |
   +-- ha conflito?
         sim -> AVISO: "Este aluno ja treina na turma X neste
                        dia e horario. Deseja continuar?"
                [Cancelar]  [Matricular assim mesmo]
         nao -> matricula
```

**Avisa, não bloqueia** (RN-83). O dono sabe coisas que o sistema não sabe.

---

## 8. Estados vazios

| Tela | Texto |
| ---- | ----- |
| Alunos | "Nenhum aluno cadastrado ainda" |
| Turmas | "Nenhuma turma cadastrada ainda" |
| Turma sem preços | "Defina os valores antes de matricular alunos" |
| Turma sem matrículas | "Nenhum aluno matriculado nesta turma" |
| Lista da aula | "Nenhum aluno nesta turma hoje" |
| **Turma sem professor** | "Sem professor definido. Esta turma não aparece para nenhum professor" |

> O último é o mais importante. É consequência direta da decisão Q8=A, e sem essa frase o dono
> lê o comportamento como defeito.

---

## 9. Acessibilidade

| Requisito | Aplicação |
| --------- | --------- |
| Alvo de toque | 44px em todo botão de dia, item de lista e campo |
| Rótulo visível | Em todo campo, inclusive nos condicionais |
| Erro anunciado | `role="alert"` e vínculo por `aria-describedby` |
| Seleção de dias | Botões alternáveis com `aria-pressed`, não caixas de seleção soltas |
| Lista da aula | Lista semântica, com contagem anunciada |
| Contraste | AA, com atenção especial à lista da aula, lida sob sol |
| Uma mão | Ações principais na metade inferior |

---

## 10. Cobertura das histórias

| História | Componentes |
| -------- | ----------- |
| US-04 | `StudentsPage`, `StudentForm`, `StudentSearch` |
| US-05 | `StudentDetail`, modal de confirmação |
| US-07 | `ClassesPage`, `ClassForm` |
| US-08 | `PriceTable` |
| US-09 | `EnrollmentModal`, `WeekdayPicker`, `AmountField` |
| US-10 | `AmountField`, com aviso de vigência |
| US-12 | `EnrollmentList`, modal de encerramento |
| US-13 | **`AttendanceList`** |

✅ As 8 histórias da U2 têm componentes definidos.
