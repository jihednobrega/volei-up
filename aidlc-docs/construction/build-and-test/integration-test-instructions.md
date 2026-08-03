# Instruções de Teste de Integração

**Situação**: ⏳ **Não executados.** Exigem banco provisionado (DT-04).

---

## Por que não foram executados

Nada neste projeto tocou um banco real ainda. Os testes existentes interceptam o argumento
enviado ao Prisma — o que pega erro de projeção e de escopo sem infraestrutura, mas **não pega**:

- migração que não aplica
- índice que não é usado
- restrição do banco que a aplicação viola
- transação que não isola o que deveria

---

## Preparar o ambiente

### 1. Subir um PostgreSQL local

```bash
docker run --name volei-up-test -e POSTGRES_PASSWORD=test \
  -e POSTGRES_DB=volei_up_test -p 5432:5432 -d postgres:16
```

### 2. Apontar as variáveis para ele

```bash
export DATABASE_URL="postgresql://postgres:test@localhost:5432/volei_up_test"
export DIRECT_URL="postgresql://postgres:test@localhost:5432/volei_up_test"
```

### 3. Aplicar o esquema

```bash
pnpm db:migrate       # cria a migração inicial e aplica
pnpm db:seed          # filial padrão, dono, categorias, texto de cobrança
```

⚠️ **A primeira migração ainda não existe.** `prisma/migrations/` está vazio, porque criá-la
exige banco. Este é o passo que a gera.

---

## Cenários

Ordenados por consequência, do maior para o menor.

### C-01 — A lista da aula do dia ⚠️

**Por que é o primeiro**: é a urgência número um do cliente, e a razão de o `EnrollmentDay`
existir.

| Passo | Ação |
| ----- | ---- |
| Preparar | Turma com terça e quinta; Joãozinho só na terça; Maria em ambos |
| Executar | Consultar a lista de terça e a de quinta |
| Esperado | Terça: Joãozinho e Maria. **Quinta: apenas Maria** |
| Verificar também | A projeção devolve **só** `id` e `name` (INV-06) |

### C-02 — Isolamento entre filiais

| Passo | Ação |
| ----- | ---- |
| Preparar | Duas filiais, cada uma com aluno, turma e pagamento |
| Executar | Toda consulta operacional, com o escopo da filial A |
| Esperado | **Nenhum** registro da filial B aparece |
| Verificar também | Buscar por identificador da filial B devolve `null`, não o registro |

### C-03 — Situação do mês com alteração de valor ⚠️

**Por que importa**: é o erro mais caro do sistema, e nenhum teste sem banco o cobre de ponta a
ponta.

| Passo | Ação |
| ----- | ---- |
| Preparar | Matrícula de R$ 150,00; alterar para R$ 180,00 com vigência em abril |
| Executar | Pagar R$ 150,00 referente a março; consultar a situação |
| Esperado | **Março quitado**, abril em aberto por R$ 180,00 |
| Falha típica | Março aparecer como parcial, faltando R$ 30,00 |

### C-04 — Matrícula e dias em transação

| Passo | Ação |
| ----- | ---- |
| Preparar | Provocar falha na gravação dos dias |
| Esperado | **Nenhuma** matrícula gravada — não existe matrícula sem dia |

### C-05 — Estorno e somatória

| Passo | Ação |
| ----- | ---- |
| Preparar | Três pagamentos no mês; estornar um |
| Esperado | O estornado continua no histórico e **sai** de toda soma |
| Verificar também | Estornar duas vezes não sobrescreve o motivo do primeiro |

### C-06 — Atribuição de receita

| Passo | Ação |
| ----- | ---- |
| Preparar | Mensalidade de março paga em maio; taxa paga em maio; retroativo de janeiro |
| Esperado | Março recebe a mensalidade; maio recebe a taxa; o mês do corte recebe o retroativo |
| Verificar também | A soma por turma bate com a receita do período |

### C-07 — Auditoria completa

| Passo | Ação |
| ----- | ---- |
| Executar | Uma operação de cada tipo |
| Esperado | Registro com autor, data e alvo em todas |
| ⚠️ Verificar | **Nenhum** registro contém senha, hash, CPF, telefone ou segredo de MFA (RN-34) |

### C-08 — Índice da consulta central

| Passo | Ação |
| ----- | ---- |
| Preparar | 500 alunos, 20 turmas, 2000 matrículas |
| Executar | `EXPLAIN ANALYZE` na consulta da lista do dia |
| Esperado | Uso do índice `(weekday, enrollmentId)`, sem varredura sequencial |

---

## Limpeza

```bash
docker rm -f volei-up-test
```

---

## O que fazer com o que aparecer

Erros encontrados aqui são de **integração**, e a correção pode ser no esquema, na consulta ou na
regra. Antes de alterar regra, confira `docs/decisoes.md` — pode ser decisão deliberada, não
defeito.
