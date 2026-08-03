# Entidades de Domínio — U2 Cadastros e Aula do Dia

**Estágio**: CONSTRUCTION — Functional Design (U2)
**Gerado em**: 2026-07-31T19:04:51Z

**Decisões**: Q1=A (CPF validado, só dígitos) · Q2=A (responsável por aluno) · Q3=A (valor novo
vale no mês seguinte) · **Q4=A** *(revisada — valor corrente com data de vigência)* · Q5=B
(avisa e permite) · Q6=B (data de início informada) · Q7=A (encerra na data informada) ·
Q8=A (professor opcional)

---

## 1. Student

| Campo | Tipo | Obrig. | Descrição |
| ----- | ---- | :----: | --------- |
| `id` | identificador | ✅ | — |
| `branchId` | referência a `Branch` | ✅ | **INV-08** |
| `name` | texto | ✅ | Nome completo |
| `birthDate` | data | ✅ | Base da regra de menoridade |
| `phone` | texto | ❌ | Contato do próprio aluno, quando adulto |
| `guardianName` | texto | ❌ | **Obrigatório se menor de 18** |
| `guardianPhone` | texto | ❌ | **Obrigatório se menor de 18** |
| `guardianCpf` | texto | ❌ | **Obrigatório se menor de 18.** Apenas dígitos |
| `active` | booleano | ✅ | Padrão verdadeiro |
| `createdAt` · `updatedAt` | data e hora | ✅ | — |

### Por que o responsável não é entidade própria

Decisão Q2=A. Dois irmãos guardam o mesmo responsável duas vezes.

Uma entidade `Guardian` permitiria agrupar a cobrança da família e atualizar o telefone num
lugar só — mas acrescenta entidade e tela ao escopo, para resolver um problema cuja dimensão
ainda não conhecemos. **Quantos irmãos a escola tem está entre as pendências do cliente.**

Se a resposta for "muitos", esta decisão merece revisão antes da U3.

### Restrições

- `guardianName`, `guardianPhone` e `guardianCpf` são obrigatórios quando o aluno é menor de 18
  na data do cadastro. A regra é de aplicação, não do banco — depende de comparação com a data
  corrente
- `guardianCpf` armazena **apenas dígitos**, com dígito verificador validado (Q1=A)
- Aluno nunca é excluído quando tem histórico financeiro — apenas inativado (RF-12)

### Índices

- `branchId` combinado com `active` — listagem cotidiana
- `branchId` combinado com `name` — busca textual
- `guardianCpf` — permite localizar irmãos apesar da decisão Q2=A

> ⚠️ **Nenhum destes campos, exceto `id` e `name`, pode alcançar o papel `TEACHER`** (INV-06).
> O módulo restrito `lib/db/teacher/` já fixa a projeção; acrescentar campo aqui não o expõe.

---

## 2. Class

| Campo | Tipo | Obrig. | Descrição |
| ----- | ---- | :----: | --------- |
| `id` | identificador | ✅ | — |
| `branchId` | referência a `Branch` | ✅ | **INV-08** |
| `name` | texto | ✅ | Ex.: "Intermediária" |
| `level` | texto | ❌ | Ex.: "Iniciante", "Competição" |
| `schedule` | texto | ✅ | Ex.: "19h às 20h30" |
| `teacherId` | referência a `User` | ❌ | **Opcional** (Q8=A) |
| `active` | booleano | ✅ | — |
| `createdAt` · `updatedAt` | data e hora | ✅ | — |

### Consequência do professor opcional

Uma turma sem professor **não aparece para ninguém** na lista da aula do dia — a consulta do
professor filtra por `teacherId`.

Isso é correto e precisa estar visível na interface, senão o dono lê como defeito.

`schedule` é texto livre, não par de horários. A escola descreve o horário em linguagem
própria, e transformar isso em campos estruturados só teria valor se o sistema precisasse
calcular sobreposição precisa — que a decisão Q5=B dispensa.

### Índices

- `branchId` combinado com `active`
- `teacherId` — base da restrição do professor

---

## 3. ClassDay

Dias em que a turma funciona. Número livre, de 1 a 7 (Q4 da Requirements Analysis).

| Campo | Tipo | Obrig. |
| ----- | ---- | :----: |
| `classId` | referência a `Class` | ✅ |
| `weekday` | `Weekday` | ✅ |

**Chave primária composta** por `classId` e `weekday` — impede o mesmo dia duas vezes no próprio
esquema, em vez de depender de validação.

---

## 4. ClassPrice

Tabela de preços por **quantidade de dias contratados** (CQ2=A da Requirements Analysis).

| Campo | Tipo | Obrig. | Descrição |
| ----- | ---- | :----: | --------- |
| `classId` | referência a `Class` | ✅ | — |
| `dayCount` | inteiro | ✅ | 1 a 7 |
| `amount` | `Cents` | ✅ | Valor mensal para essa quantidade |

**Chave primária composta** por `classId` e `dayCount`.

### Sem proporcionalidade imposta

O preço de 2 dias **não** precisa ser o dobro do de 1 dia — escolas costumam cobrar menos. Por
isso é tabela, e não valor por dia multiplicado.

Uma turma que funciona em 3 dias deve ter preços para 1, 2 e 3. Faltar uma linha significa que
aquela combinação não pode ser contratada.

---

## 5. Enrollment ⚠️

> **Entidade central do sistema.** Cinco componentes dependem dela. Garante **INV-01**,
> **INV-02** e **INV-03**.

| Campo | Tipo | Obrig. | Descrição |
| ----- | ---- | :----: | --------- |
| `id` | identificador | ✅ | — |
| `branchId` | referência a `Branch` | ✅ | **INV-08** |
| `studentId` | referência a `Student` | ✅ | — |
| `classId` | referência a `Class` | ✅ | — |
| `monthlyAmount` | `Cents` | ✅ | Valor **em vigor** (INV-02) |
| `nextAmount` | `Cents` | ❌ | Valor futuro, aguardando vigência |
| `nextAmountEffectiveFrom` | data | ❌ | Primeiro dia do mês em que `nextAmount` passa a valer |
| `dueDay` | inteiro 1–31 | ✅ | Dia de vencimento (INV-03) |
| `startedAt` | data | ✅ | Informada pelo dono, podendo ser retroativa (Q6=B) |
| `endedAt` | data | ❌ | Informada no encerramento (Q7=A) |
| `active` | booleano | ✅ | — |
| `createdAt` · `updatedAt` | data e hora | ✅ | — |

### O par `nextAmount` / `nextAmountEffectiveFrom`

É a resolução da contradição entre Q3=A e Q4.

Alterar o valor no dia 15 de março **não** sobrescreve `monthlyAmount`. Grava `nextAmount` com
`nextAmountEffectiveFrom` em 1º de abril. Março continua valendo R$ 150; abril passa a valer
R$ 250.

**Sem promoção agendada.** O valor em vigor é sempre **derivado** por função pura:

```text
amountInForce(enrollment, referenceDate):
    se nextAmountEffectiveFrom existe e <= referenceDate
        -> nextAmount
    senao
        -> monthlyAmount
```

Não existe rotina que "promova" o valor na virada do mês. Uma rotina assim poderia falhar,
atrasar ou rodar duas vezes — e o valor cobrado dependeria de infraestrutura, não de regra.
Derivando, o resultado é o mesmo em qualquer momento e é testável por propriedade.

### Restrições

- `monthlyAmount` e `nextAmount` nunca negativos
- `monthlyAmount` igual a zero significa **isento** (bolsa integral, CQ4=A)
- `nextAmountEffectiveFrom` sempre no primeiro dia de um mês
- `nextAmount` e `nextAmountEffectiveFrom` existem juntos ou não existem
- `endedAt`, quando presente, não é anterior a `startedAt`
- O mesmo aluno não tem duas matrículas **ativas** na mesma turma

### Índices

- `branchId` combinado com `active`
- `studentId` — matrículas do aluno
- `classId` combinado com `active` — **base da consulta central**
- `dueDay` combinado com `active` — vencimentos do dia, usado pela U4

---

## 6. EnrollmentDay ⚠️

> **A tabela que sustenta o INV-01.**

| Campo | Tipo | Obrig. |
| ----- | ---- | :----: |
| `enrollmentId` | referência a `Enrollment` | ✅ |
| `weekday` | `Weekday` | ✅ |

**Chave primária composta** por `enrollmentId` e `weekday`.

### Por que tabela própria

A consulta central do sistema — *quem treina nesta turma nesta quinta-feira* — é uma junção
direta e indexável aqui. Com coluna de lista ou com sete colunas booleanas, viraria varredura
com filtro em memória.

Como essa consulta roda várias vezes por dia, na quadra, com rede móvel, a diferença é sentida.

### Restrição estrutural

Todo `weekday` de uma matrícula **deve existir** entre os `ClassDay` da turma. A verificação é
de aplicação — o banco não expressa essa relação —, e é a primeira regra a testar.

### Índice

- `weekday` combinado com `enrollmentId` — sentido da consulta central

---

## 7. Diagrama de relacionamentos

```text
Branch 1 ----< Student        (branchId, INV-08)
Branch 1 ----< Class          (branchId, INV-08)
Branch 1 ----< Enrollment     (branchId, INV-08)

User   0..1 --< Class         (teacherId, opcional)

Class  1 ----< ClassDay       (dias em que funciona)
Class  1 ----< ClassPrice     (preco por quantidade de dias)

Student 1 ---< Enrollment     (aluno pode ter varias)
Class   1 ---< Enrollment     (turma tem varias)

Enrollment 1 --< EnrollmentDay  (INV-01: dias escolhidos)
```

**A consulta central percorre**: `Class` → `Enrollment` (ativa) → `EnrollmentDay` (dia) →
`Student` (nome).

---

## 8. Propriedades testáveis (PBT-01)

| Componente | Propriedade | Categoria |
| ---------- | ----------- | --------- |
| CPF | Todo CPF gerado com dígito verificador correto é aceito; alterar um dígito o invalida | Invariante |
| Menoridade | A exigência de responsável muda exatamente na virada dos 18 anos | Invariante |
| Preço | `priceFor` devolve valor apenas para quantidades presentes na tabela | Invariante |
| Matrícula | Os dias escolhidos são sempre subconjunto dos dias da turma | Invariante |
| Matrícula | `amountInForce` nunca devolve valor negativo | Invariante |
| Matrícula | `amountInForce` é estável dentro do mesmo mês | Invariante |
| Matrícula | Antes da data de vigência devolve o valor antigo; a partir dela, o novo | Invariante |
| Lista da aula | Um aluno aparece no dia **se e somente se** sua matrícula ativa inclui aquele dia | Invariante |
| Lista da aula | Nenhum registro devolvido ao professor contém campo fora de `{ id, name }` | Invariante |
| Escopo | Nenhuma consulta retorna registro fora das filiais do usuário | Invariante |

A oitava é a formulação exata do INV-01, e a mais importante desta unidade.
