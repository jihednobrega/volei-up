# Resumo da Camada de Repositório — U1

**Estágio**: CONSTRUCTION — Code Generation, Steps 6 e 7
**Gerado em**: 2026-07-31T19:04:51Z

---

## Arquivos

| Arquivo | Responsabilidade |
| ------- | ---------------- |
| `src/lib/db/client.ts` | Instância única do Prisma. **Única fronteira com o banco** |
| `src/lib/db/users.ts` | Usuários. Projeção padrão sem hash de senha |
| `src/lib/db/branches.ts` | Filiais e vínculos de usuário |
| `src/lib/db/audit.ts` | Auditoria, somente escrita, com filtro por lista de permissão |
| `src/lib/db/login-attempts.ts` | Contagens do rate limiting |
| `src/lib/db/teacher/index.ts` | **Módulo restrito** do papel `TEACHER` |

---

## Fronteira estrutural

`client.ts` é o único arquivo que importa `PrismaClient`. Nenhum módulo de domínio, ação ou
tela acessa o banco diretamente.

A regra é verificável por busca: qualquer ocorrência de `@prisma/client` fora de `src/lib/db/`
que não seja importação de tipo indica violação.

---

## Decisões estruturais

**A lista de permissão da auditoria já cobre entidades inexistentes.** `STUDENT`, `CLASS`,
`ENROLLMENT`, `PAYMENT` e `EXPENSE` estão declaradas antes de as entidades existirem. Quando a
U2 criar `Student`, a regra já está em vigor — um campo novo nasce fora do registro, sem
depender de alguém lembrar.

**`findByEmailForAuthentication` é a única consulta que devolve `passwordHash`**, e o nome
declara isso. Qualquer uso fora do fluxo de autenticação fica visível em revisão de código.

**`createUser` e `setUserBranches` operam em transação.** Sem isso haveria uma janela em que o
usuário existe sem filial — estado em que nenhuma consulta operacional funciona para ele,
violando a RN-50.

**`countRecentAttemptsFromOrigin` conta todas as tentativas, não apenas as falhas.** O ataque
que esse controle detém é a varredura de muitos e-mails com uma tentativa cada; contar só
falhas deixaria a brecha aberta caso alguma acertasse.

**`purgeOldAttempts` existe, e `purgeAuditLogs` não.** As tentativas são descartáveis por
natureza; a auditoria é permanente. A ausência da segunda função é a garantia estrutural do
SECURITY-14.

---

## Módulo restrito do professor

Duas funções da U1 devolvem lista vazia, porque turmas e matrículas só existem na U2. O que já
está estabelecido é o **contrato**:

| Contrato | Campos |
| -------- | ------ |
| `TeacherStudentView` | `id`, `name` |
| `TeacherClassView` | `id`, `name`, `schedule` |

E, mais importante, o contrato é **verificável em tempo de execução**. O tipo sozinho não
protege: um `select` errado no Prisma devolve campos extras que o TypeScript aceita por
compatibilidade estrutural.

`TEACHER_STUDENT_FIELDS`, `FORBIDDEN_TEACHER_FIELDS` e `findProjectionViolations` tornam o
INV-06 testável agora e continuarão valendo na U2 — bastará passar o resultado da consulta real
para a mesma função.

Toda função recebe `teacherId` como **primeiro parâmetro**, fixando desde já que a autorização
é parte da consulta, não uma verificação anterior que se possa esquecer.

---

## Testes

| Arquivo | Exemplos | Propriedades |
| ------- | -------: | -----------: |
| `db/audit.test.ts` | 6 | 4 |
| `db/teacher/index.test.ts` | 6 | 3 |

### O que está coberto

**Filtro da auditoria (RN-33, RN-34)** — verificado por propriedade sobre entidades
contaminadas geradas arbitrariamente: objetos com campos legítimos misturados a `passwordHash`,
`cpf`, `guardianPhone`, `mfaSecret` e `token`. Para qualquer alvo e qualquer entidade, nenhum
campo sensível atravessa.

**Contrato de projeção (NFR-37)** — inclui a propriedade "todo registro completo de aluno viola
o contrato", que confirma que o teste realmente detecta o erro que se pretende evitar. Sem ela,
um teste que sempre passa daria falsa segurança.

### O que **não** está coberto, e por quê

| Item | Motivo |
| ---- | ------ |
| Testes de integração das operações | Requerem banco de teste provisionado |
| Propriedade do escopo de filial (NFR-38) | Requer banco com dados de mais de uma filial |

Executados na fase de Build and Test, com `DATABASE_URL` apontando para o banco de homologação.
Marcá-los como concluídos agora seria falso.

As duas propriedades verificáveis sem banco são justamente as que protegem dado pessoal — e
essas estão cobertas.
