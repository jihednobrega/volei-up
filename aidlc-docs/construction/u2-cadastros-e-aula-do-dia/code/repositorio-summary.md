# Resumo da Camada de Repositório — U2

**Estágio**: CONSTRUCTION — Code Generation, Steps 5 e 6
**Gerado em**: 2026-07-31T19:04:51Z

---

## Arquivos

| Arquivo | Responsabilidade |
| ------- | ---------------- |
| `src/lib/db/students.ts` | Alunos, busca, irmãos por CPF |
| `src/lib/db/classes.ts` | Turmas, dias, tabela de preços |
| `src/lib/db/enrollments.ts` | Matrículas e agendamento de valor |
| `src/lib/db/teacher/index.ts` | **A consulta central**, agora implementada |

---

## A consulta central

`findStudentsInClassOnDay` resolve o cenário que dá razão ao `EnrollmentDay`:

```text
Joãozinho matriculado só na terça  ->  NÃO aparece na quinta
Maria matriculada terça e quinta   ->  aparece nos dois dias
```

Três decisões estão nela:

**A autorização é parte do `where`.** `class: { teacherId }` dentro da consulta. Não há
verificação anterior que alguém possa esquecer, e a assinatura exige o professor.

**A projeção é `{ id, name }`.** O dado protegido nunca sai do banco. Não existe mapeamento
removendo campos depois, porque o que não é buscado não pode vazar.

**Uma única ida ao banco.** Buscar matrículas e depois os alunos, um a um, produziria dezenas
de consultas — inaceitável numa tela aberta na quadra, com rede móvel.

### `teacherOwnsClass` existe por usabilidade, não só por segurança

Sem ela, um professor acessando turma alheia por identificador direto receberia **lista
vazia** — que pareceria "turma sem alunos" e o confundiria. Com ela, o acesso é negado e
registrado (RN-97).

---

## Padrões repetidos nos três repositórios

**`findFirst` com filtro de filial, nunca `findUnique` por id.** `findUnique` ignoraria o
escopo: informar o identificador de um registro de outra filial devolveria o dado.

**`updateMany` com filtro de filial para alterações.** Mesma razão, do lado da escrita.

**Transação onde o estado intermediário seria inválido**: matrícula com seus dias, turma com
seus dias, aluno inativado com suas matrículas encerradas.

`deactivateStudent` é o caso mais claro: separar as operações deixaria o aluno inativo com
matrícula ativa — sumindo das listas mas continuando a gerar vencimento.

**`scheduleAmountChange` não sobrescreve o valor corrente** (RN-86). Existe uma função
separada, `setCurrentAmount`, usada apenas na criação e para cancelar uma alteração pendente —
nunca para aplicar uma.

---

## Testes

| Arquivo | Exemplos |
| ------- | -------: |
| `teacher/query-contract.test.ts` | 12 |
| `branch-scope.test.ts` | 8 |

### Mudança de abordagem em relação à U1

Na U1, a projeção do professor foi verificada sobre objetos construídos no teste. Aqui é
verificada **sobre a consulta real**, interceptando o argumento enviado ao Prisma.

A diferença é prática: um teste sobre o resultado só pegaria o vazamento com banco e dados.
Interceptando a consulta, a violação aparece no momento em que alguém acrescenta um campo ao
`select` — no portão de integração contínua, sem infraestrutura.

### Quatro verificações que importam

| Verificação | Por quê |
| ----------- | ------- |
| A projeção contém exatamente os campos permitidos | Erosão da allow list |
| Não usa `include` | `include` traz todos os campos escalares por padrão e vazaria CPF |
| A autorização está dentro do `where` | Verificação anterior pode ser esquecida |
| Consulta única | N+1 numa tela usada na quadra, com rede móvel |

### O teste estrutural do escopo

O último teste de `branch-scope.test.ts` percorre **todas as consultas de leitura** da unidade
e exige `branchId` no `where` de cada uma. Uma consulta nova escrita sem o filtro reprova ali,
sem depender de alguém lembrar de testá-la.

### Um detalhe que confirma o desenho

Construir um `BranchScope` no teste exigiu asserção de tipo. É o INV-08 funcionando: **não há
construtor público**, nem para teste.

---

## O que não está coberto

| Item | Motivo |
| ---- | ------ |
| Integração com dados reais | Requer banco provisionado |
| Correção do resultado da consulta central | Requer massa com dois alunos em dias diferentes |

Rodam na fase de Build and Test. A **forma** da consulta está verificada; o que falta é
confirmar o resultado sobre dados.
