# Entidades de Domínio — U1 Fundação e Acesso

**Estágio**: CONSTRUCTION — Functional Design (U1)
**Gerado em**: 2026-07-31T19:04:51Z
**Decisões**: Q1=A (entidade única com papel) · Q2=B (troca no primeiro acesso) · Q3=A (dono
redefine) · Q4=A (atraso progressivo) · Q5=A (MFA opcional) · Q6=B (sessão longa) · Q7=C
(antes/depois em financeiro e matrícula) · Q8=B (estados vazios preparados)

---

## 1. Tipos de núcleo

Definidos nesta unidade, consumidos por todas as demais.

| Tipo | Definição | Invariante |
| ---- | --------- | ---------- |
| `Centavos` | Inteiro. Valor monetário em centavos, nunca decimal | **INV-04** |
| `DiaSemana` | Enumeração: `SEGUNDA`, `TERCA`, `QUARTA`, `QUINTA`, `SEXTA`, `SABADO`, `DOMINGO` | INV-01 |
| `Mes` | Ano e mês, sem dia. Representa o mês de referência de uma cobrança | — |
| `Papel` | Enumeração: `DONO`, `PROFESSOR` | INV-06 |

> `Centavos` é um inteiro por definição de tipo. Não existe função de conversão para decimal
> em nenhum ponto do sistema — a ausência é o que sustenta o INV-04.

---

## 2. Usuario

Entidade única para dono e professores, distinguidos por papel (Q1=A).

| Campo | Tipo | Obrigatório | Descrição |
| ----- | ---- | :---------: | --------- |
| `id` | identificador | ✅ | Chave primária |
| `nome` | texto | ✅ | Nome de exibição |
| `email` | texto | ✅ | **Único**. Identificador de entrada |
| `senhaHash` | texto | ✅ | Hash adaptativo. **Nunca a senha em claro** |
| `papel` | `Papel` | ✅ | `DONO` ou `PROFESSOR` |
| `ativo` | booleano | ✅ | Padrão verdadeiro. Falso impede a entrada |
| `precisaTrocarSenha` | booleano | ✅ | Verdadeiro após criação e após redefinição pelo dono |
| `mfaAtivo` | booleano | ✅ | Padrão falso (Q5=A) |
| `mfaSegredo` | texto | ❌ | Segredo do aplicativo autenticador. Nulo enquanto MFA estiver desativado |
| `criadoEm` | data e hora | ✅ | — |
| `atualizadoEm` | data e hora | ✅ | — |

### Restrições

- `email` é único em todo o sistema, sem distinção de maiúsculas
- Deve existir **ao menos um** usuário ativo com papel `DONO` — a última conta de dono não pode ser desativada
- `mfaSegredo` é obrigatório quando `mfaAtivo` for verdadeiro
- Usuário nunca é excluído — apenas desativado, preservando a integridade dos registros de auditoria que o referenciam

### Índices

- `email` — único, usado em toda tentativa de entrada
- `papel` combinado com `ativo` — usado na listagem de professores

### Nota de privacidade

Esta entidade **não** armazena telefone, CPF nem qualquer dado pessoal além de nome e e-mail.
Dados pessoais de alunos e responsáveis pertencem a entidades da U2 e nunca se misturam à
entidade de acesso.

---

## 2.1 Unidade *(acrescentado em 31/07/2026)*

| Campo | Tipo | Obrigatório | Descrição |
| ----- | ---- | :---------: | --------- |
| `id` | identificador | ✅ | — |
| `nome` | texto | ✅ | Nome da unidade ou filial |
| `ativo` | booleano | ✅ | Padrão verdadeiro |
| `criadoEm` | data e hora | ✅ | — |

### Restrições

- Deve existir **ao menos uma** unidade ativa. A última não pode ser inativada
- Uma unidade com alunos, turmas ou lançamentos não pode ser excluída — apenas inativada
- Na instalação, uma unidade padrão é criada automaticamente, para que o sistema opere sem
  exigir configuração inicial do usuário (RF-58)

---

## 2.2 UsuarioUnidade *(acrescentado em 31/07/2026)*

Vínculo entre usuário e unidade. Um usuário pode atuar em uma ou mais.

| Campo | Tipo | Obrigatório | Descrição |
| ----- | ---- | :---------: | --------- |
| `usuarioId` | referência a `Usuario` | ✅ | — |
| `unidadeId` | referência a `Unidade` | ✅ | — |
| `criadoEm` | data e hora | ✅ | — |

### Restrições

- Chave primária composta por `usuarioId` e `unidadeId`
- Todo usuário deve ter **ao menos um** vínculo (RF-53)
- Ao criar a primeira unidade, o dono é vinculado a ela automaticamente

### Índices

- `usuarioId` — resolução do escopo a cada operação, consulta de altíssima frequência
- `unidadeId` — listagem de usuários por unidade

---

## 2.3 Impacto do INV-08 nas entidades futuras

Toda entidade operacional das unidades seguintes ganha `unidadeId` **obrigatório**:

| Unidade | Entidades que ganham `unidadeId` |
| ------- | -------------------------------- |
| U2 | `Aluno`, `Turma`, `Matricula` |
| U3 | `Pagamento`, `Despesa`, `CategoriaDespesa` |

> **Por que agora e não depois**: a U2 entra em produção (decisão Q5=B). Acrescentar
> `unidadeId` na U3 exigiria migrar dados reais de matrícula e financeiro para preenchê-lo
> retroativamente. Definir a coluna agora custa uma linha de esquema.

`RegistroAuditoria` também ganha `unidadeId` opcional — nulo em eventos de acesso, preenchido
em alterações de dado operacional.

---

## 3. Sessao

Gerida pela biblioteca de autenticação; descrita aqui pelo comportamento esperado.

| Aspecto | Definição |
| ------- | --------- |
| Armazenamento | Cookie `httpOnly`, `secure`, `sameSite=lax` |
| Conteúdo | Identificador do usuário e papel. **Nenhum dado sensível** |
| Duração | Longa, renovada a cada uso (Q6=B) |
| Invalidação | Encerramento explícito, desativação do usuário, ou troca de senha |
| Verificação | O papel é reconferido no servidor a cada operação, **não** confiando apenas no conteúdo do cookie |

> A última linha importa: um usuário rebaixado de `DONO` para `PROFESSOR` perde o acesso
> imediatamente, sem depender da expiração do cookie.

---

## 4. RegistroAuditoria

Somente escrita. Não existe operação de alteração nem de remoção (SECURITY-14).

| Campo | Tipo | Obrigatório | Descrição |
| ----- | ---- | :---------: | --------- |
| `id` | identificador | ✅ | — |
| `autorId` | referência a `Usuario` | ❌ | Nulo em eventos anteriores à autenticação, como falha de entrada |
| `acao` | enumeração | ✅ | `ENTRADA`, `FALHA_ENTRADA`, `SAIDA`, `ACESSO_NEGADO`, `CRIACAO`, `ALTERACAO`, `DESATIVACAO` |
| `alvoTipo` | texto | ❌ | Entidade afetada: `USUARIO`, `MATRICULA`, `PAGAMENTO`, `DESPESA` |
| `alvoId` | texto | ❌ | Identificador do registro afetado |
| `valorAnterior` | JSON | ❌ | **Somente** em alterações financeiras e de matrícula (Q7=C) |
| `valorNovo` | JSON | ❌ | Idem |
| `emailTentado` | texto | ❌ | Em falha de entrada, quando não há autor identificado |
| `criadoEm` | data e hora | ✅ | — |

### Restrições absolutas de conteúdo

> ⚠️ **Nunca podem aparecer neste registro**, em nenhum campo, nem mesmo como valor anterior:
> senha em claro, hash de senha, CPF, telefone, segredo de MFA.
>
> Essa proibição é regra de negócio, não recomendação (RNF-15, SECURITY-03). A serialização de
> `valorAnterior` e `valorNovo` deve filtrar campos sensíveis por lista de permissão, não por
> lista de exclusão — um campo novo nasce fora do registro.

### Escopo do antes/depois nesta unidade

A U1 constrói a **estrutura** capaz de gravar valores antes e depois, mas ainda não há
alteração financeira nem de matrícula para registrar. O uso efetivo começa na U2 (matrículas) e
na U3 (lançamentos). Construir a estrutura agora evita migração de dados de auditoria depois.

### Índices

- `criadoEm` — ordenação e retenção
- `alvoTipo` combinado com `alvoId` — consulta do histórico de um registro
- `autorId` — consulta por autor

---

## 5. TentativaAcesso

Alimenta o atraso progressivo (Q4=A).

| Campo | Tipo | Obrigatório | Descrição |
| ----- | ---- | :---------: | --------- |
| `id` | identificador | ✅ | — |
| `email` | texto | ✅ | E-mail tentado, em minúsculas |
| `sucesso` | booleano | ✅ | — |
| `criadoEm` | data e hora | ✅ | — |

### Comportamento

- Registra **toda** tentativa, com sucesso ou sem
- Uma entrada bem-sucedida zera a contagem de falhas daquele e-mail
- Registros mais antigos que a janela de avaliação podem ser descartados

### Índices

- `email` combinado com `criadoEm` — consulta da janela recente

### Por que é separada de `RegistroAuditoria`

Poderiam ser a mesma tabela, mas têm ciclos de vida opostos: a auditoria é permanente e nunca
apagada; as tentativas são descartáveis e consultadas em alta frequência a cada entrada.
Misturá-las tornaria a consulta de força bruta cara e a retenção da auditoria confusa.

---

## 6. Relacionamentos

```text
Usuario 1 ----< RegistroAuditoria     (autorId, opcional)
Usuario 1 ----< Sessao                (gerida pela biblioteca)

TentativaAcesso                       sem relacionamento; referencia e-mail por valor,
                                      pois a tentativa pode citar e-mail inexistente
```

**Nota**: `TentativaAcesso` referencia o e-mail como texto, não como chave estrangeira,
justamente porque precisa registrar tentativas contra e-mails que não existem — que é o caso
típico de um ataque.

---

## 7. Entidades previstas para as unidades seguintes

Registradas aqui para que o desenho do esquema já as antecipe e evite migração desnecessária.

| Unidade | Entidades |
| ------- | --------- |
| U2 | `Aluno`, `Responsavel`, `Turma`, `TurmaDia`, `TurmaPreco`, `Matricula`, `MatriculaDia` |
| U3 | `Pagamento`, `Despesa`, `CategoriaDespesa` |
| U4 | Nenhuma entidade nova — apenas leitura |

A entidade `Turma` da U2 referenciará `Usuario` como professor responsável, o que já é possível
pela decisão Q1=A.

---

## 8. Propriedades testáveis (PBT-01)

| Entidade ou tipo | Propriedade | Categoria |
| ---------------- | ----------- | --------- |
| `Centavos` | Soma é comutativa e associativa, para qualquer conjunto de valores | Invariante |
| `Centavos` | Soma de lista vazia é zero | Invariante |
| `Centavos` | `paraCentavos` seguido de `formatarBRL` preserva o valor, para toda entrada válida | Round-trip |
| `Mes` | Conversão de data para mês de referência é estável dentro do mesmo mês | Invariante |
| `DiaSemana` | Toda data mapeia para exatamente um dia da semana no fuso da escola | Invariante |
| `RegistroAuditoria` | Nenhuma serialização de valor anterior ou novo contém campo sensível, para qualquer entidade gerada | Invariante |

A última é a mais importante desta unidade: é um teste de propriedade que gera entidades
arbitrárias e falha se qualquer campo sensível atravessar a serialização da auditoria.
