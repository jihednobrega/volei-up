# Resumo da Camada de Ações — U2

**Estágio**: CONSTRUCTION — Code Generation, Steps 8 e 9
**Gerado em**: 2026-07-31T19:04:51Z

---

## Arquivos

| Arquivo | Ações |
| ------- | ----: |
| `src/lib/schemas/student.ts` | — |
| `src/lib/schemas/class.ts` | — |
| `src/lib/schemas/enrollment.ts` | — |
| `src/lib/actions/students.ts` | 7 |
| `src/lib/actions/classes.ts` | 7 |
| `src/lib/actions/enrollments.ts` | 6 |

---

## O conflito de horário volta como sucesso, não como falha

Decisão de desenho incomum, registrada no código:

```typescript
return success<ScheduleConflictWarning>({ kind: 'SCHEDULE_CONFLICT', conflicts })
```

Nada deu errado — o dono precisa decidir. Devolver como falha faria a interface tratar um aviso
como erro, e o caminho natural do desenvolvedor seria bloquear. Como sucesso com carga
informativa, a interface pergunta e ele confirma (RN-83).

---

## A ordem das verificações em `enrollStudentAction`

| # | Verificação | Regra |
| - | ----------- | ----- |
| 1 | Aluno e turma na mesma filial | RN-102 |
| 2 | **Dias pertencem à turma** | INV-01, RN-73 |
| 3 | Duplicidade na mesma turma | RN-82 |
| 4 | Conflito de horário — avisa | RN-83 |

A ordem é deliberada: as três primeiras impedem, a última apenas informa. Verificar o conflito
antes seria gastar consulta num caso que pode nem chegar a ser gravado.

As consultas de aluno e turma já filtram pelo escopo, então `null` significa "de outra filial
ou inexistente" — e a resposta é a mesma para os dois casos, sem revelar qual.

---

## A regra que evita o aluno sumir sem explicação

`updateClassAction` calcula os dias **removidos** e conta matrículas ativas neles:

> *"3 matrículas ativas usam estes dias. Altere as matrículas antes de remover o dia da turma."*

Sem a RN-68, o dono removeria a quinta-feira da turma e três alunos desapareceriam da lista de
chamada sem nenhuma pista do motivo.

---

## A tabela de preços converte texto, nunca assume zero

`setClassPricesAction` usa `parseCents` em cada valor digitado e **recusa entrada
irreconhecível, indicando o dia**. Converter para zero transformaria um erro de digitação numa
isenção silenciosa — que só apareceria no relatório do fim do mês.

---

## Alterar dias sugere valor, não impõe

`changeEnrollmentDaysAction` devolve o valor sugerido pela nova quantidade **sem aplicá-lo**.
Mudar os dias e mudar o valor são decisões separadas: o dono pode ter combinado outra coisa com
a família.

---

## Alterar valor nunca sobrescreve o corrente

`changeEnrollmentAmountAction` chama `scheduleAmountChange`, que grava `nextAmount` com vigência
no primeiro dia do mês seguinte (RN-86). A ação devolve a data de vigência para que a interface
possa dizer *"o novo valor passa a valer em 1º de abril"*.

Existe uma função separada, `setCurrentAmount`, usada apenas na criação e para cancelar uma
alteração pendente — nunca para aplicar uma.

---

## Testes

| Arquivo | Exemplos | Propriedades |
| ------- | -------: | -----------: |
| `schemas/u2-schemas.test.ts` | 24 | 5 |

### Um problema apontado no próprio teste

`studentSchema` chama `new Date()` internamente para decidir se exige responsável, o que o
torna dependente do relógio.

A divisão correta ficou registrada: os testes do schema usam datas longe da fronteira, e **a
regra na virada exata dos 18 anos é testada em `domain/student.test.ts`**, onde a data de
referência é injetada.

O schema traduz entrada; o domínio decide a regra. Testar a fronteira no schema seria testar o
relógio.

### Três verificações que travam decisões

| Verificação | O que protege |
| ----------- | ------------- |
| A mensagem indica **qual** dado de responsável falta | Contra genericizar para "dados inválidos" |
| A tabela aceita valores não proporcionais | Contra uma "correção" que impediria a política real da escola |
| A confirmação de conflito vem falsa por padrão | Contra um formulário pular o aviso da RN-83 |

---

## O que não está coberto

| Item | Motivo |
| ---- | ------ |
| Cenários de erro das ações | Requerem banco e sessão |
| Conflito de horário ponta a ponta | Idem |

A lógica por trás dos dois já está coberta na camada de domínio: `findScheduleConflicts` e
`daysBelongToClass` têm propriedades verificadas.
