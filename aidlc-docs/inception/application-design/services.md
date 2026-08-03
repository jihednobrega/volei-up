# Serviços e Orquestração

**Estágio**: INCEPTION — Application Design
**Gerado em**: 2026-07-31T19:04:51Z

---

## 1. O que é um serviço neste sistema

A camada de orquestração é composta por **Server Actions** (`lib/actions/**`). Cada action é
uma unidade de trabalho completa, e todas seguem a mesma sequência de seis passos:

```text
1. AUTORIZAR    guarda de papel (requireDono / requireProfessor)
2. VALIDAR      schema Zod sobre a entrada, no servidor
3. CARREGAR     buscar do banco o que a regra precisa
4. DECIDIR      chamar a camada de dominio (funcao pura)
5. PERSISTIR    gravar o resultado, dentro de transacao quando necessario
6. AUDITAR      registrar autor e data/hora
```

Nenhum passo pode ser pulado por conveniência. O passo 1 dentro da action é obrigatório mesmo
existindo middleware de rota — o middleware protege a navegação, a guarda protege a operação.

---

## 2. Serviços transversais

### S-01 — Serviço de Autorização

**Módulo**: `lib/auth.ts` · **Componente**: C-03

Ponto único de decisão sobre quem pode o quê. Exposto por guardas que devolvem o usuário
autenticado ou interrompem a operação.

| Guarda | Efeito |
| ------ | ------ |
| `requireUsuario()` | Exige sessão válida |
| `requireDono()` | Exige papel `DONO` |
| `requireProfessor()` | Exige papel `PROFESSOR` |
| `professorRespondePor(id, turmaId)` | Verifica responsabilidade sobre a turma |

**Isolamento (SECURITY-11)**: a lógica de autorização vive exclusivamente neste módulo e no
módulo restrito `lib/db/professor/`. Não há verificação de papel espalhada por componentes de
apresentação.

**Defesa em profundidade**: três camadas independentes — middleware de rota, guarda na action e
projeção mínima na consulta. Nenhuma delas é a única linha de defesa.

---

### S-02 — Serviço de Auditoria

**Módulo**: `lib/db/auditoria.ts` · **Componente**: C-04

Acionado como último passo de toda action que altera estado. Registra autor, data/hora e alvo.

| Evento auditado | Origem |
| --------------- | ------ |
| Lançamento financeiro criado | `lancarPagamento`, `lancarDespesa`, `registrarTaxaMatricula` |
| Matrícula criada ou alterada | `matricular`, `ajustarValorMatricula`, `encerrarMatricula` |
| Entrada, falha de autenticação, acesso negado | S-01 |

Somente escrita. A ausência de operações de alteração e remoção é a garantia estrutural do
SECURITY-14.

---

### S-03 — Serviço de Tratamento de Erro

**Decisão Q5=C** — modelo híbrido.

| Tipo de falha | Tratamento | Resultado ao usuário |
| ------------- | ---------- | -------------------- |
| Validação (schema, regra de negócio) | Retorno `{ ok: false, erro }` | Mensagem específica e acionável |
| Autorização negada | Interrupção pela guarda | Redirecionamento ou negação |
| Falha inesperada (banco, rede) | Exceção capturada pelo tratador global | Mensagem genérica (RNF-17); detalhe registrado internamente |

**Conformidade SECURITY-15**: falha fecha o acesso, nunca abre. Erro previsível não vira
exceção; falha real não vira `{ ok: false }` silencioso.

---

## 3. Orquestração dos fluxos críticos

### F-01 — Matricular aluno (US-09, US-10)

```text
matricular(form)
  |
  +-- requireDono()                                    autorizar
  +-- matriculaSchema.safeParse(form)                  validar
  +-- turmas.porId(turmaId)                            carregar
  |
  +-- dominio.diasPertencemATurma(escolhidos, turma)   decidir
  |     falha -> { ok: false, erro }
  +-- dominio.valorSugerido(turma.tabela, dias)
  +-- dominio.valorValido(valorFinal)
  |
  +-- matriculas.criar(dados, autor)                   persistir (transacao:
  |                                                    matricula + dias juntos)
  +-- auditoria.registrarAlteracao(...)                auditar
  +-- revalidar cache das telas afetadas
```

**Ponto de atenção**: matrícula e seus dias são gravados na mesma transação. Matrícula sem dias
violaria o INV-01 e produziria aluno invisível em toda lista de chamada.

---

### F-02 — Consultar a lista da aula do dia (US-13)

```text
pagina /turmas/[id]/[dia]  (Server Component)
  |
  +-- requireProfessor()                               autorizar
  +-- calendario.diaDaSemanaDe(agora)                  resolver o dia no fuso da escola
  |
  +-- db.professor.alunosDaAula(professorId, turmaId, dia)
  |     |
  |     +-- filtra por professorId  -> autorizacao na propria consulta
  |     +-- filtra por turmaId e dia
  |     +-- exclui aluno e matricula inativos
  |     +-- projecao fixa: { id, nome }
  |
  +-- renderiza a lista
```

**Ponto de atenção**: não há camada de mapeamento removendo campos. A consulta nunca carrega
dado proibido do banco — o que não é buscado não pode vazar (Q3=B).

---

### F-03 — Lançar pagamento pelo celular (US-14)

```text
lancarPagamento(form)
  |
  +-- requireDono()                                    autorizar
  +-- pagamentoSchema.safeParse(form)                  validar
  +-- matriculas.porId(matriculaId)                    carregar
  |
  +-- dominio.dinheiro.paraCentavos(valor)             decidir
  +-- dominio.mesDeReferencia / validacao do mes
  |
  +-- pagamentos.registrar(dados, autor)               persistir
  +-- auditoria.registrarAlteracao(...)                auditar
  +-- revalidar tela inicial e situacao da matricula
```

**Restrição de desempenho**: este é o caminho mais curto do produto — no máximo 3 toques desde
a tela inicial (RNF-02). A orquestração precisa refletir isso: uma única ação, sem etapas
intermediárias de confirmação.

---

### F-04 — Apurar relatórios (US-17, US-18)

```text
pagina /relatorios  (Server Component)
  |
  +-- requireDono()                                    autorizar
  +-- calendario.limitesDoPeriodo(periodo)             resolver intervalo
  |
  +-- db.relatorios.pagamentosAgrupadosPorTurma(ini, fim)   banco: filtra e agrupa
  +-- db.relatorios.despesasDoPeriodo(ini, fim)             banco: filtra
  +-- db.relatorios.matriculasAtivasNoPeriodo(ini, fim)
  |
  +-- dominio.receitaPorTurma(agrupados)               dominio: soma (INV-04)
  +-- dominio.resultadoDoPeriodo(receita, despesa)
  +-- dominio.inadimplentes(matriculas, pagamentos, mes)
  +-- dominio.contarIsentos(matriculas)
  |
  +-- renderiza
```

**Divisão Q7=C explícita**: o banco entrega lançamentos agrupados; nenhuma soma monetária
acontece em SQL. Toda aritmética fica em função pura, alcançável pelos testes obrigatórios.

---

## 4. Padrões transversais de orquestração

| Padrão | Regra |
| ------ | ----- |
| **Transação** | Operações que gravam mais de uma tabela relacionada (matrícula + dias) ocorrem em transação única |
| **Revalidação de cache** | Toda action que altera estado revalida as telas afetadas |
| **Idempotência** | Ações de inativação e encerramento são idempotentes: repetir não altera o resultado |
| **Injeção de tempo** | Nenhuma função de domínio lê o relógio; a data de referência é sempre parâmetro |
| **Fronteira do Prisma** | Somente `lib/db/**` importa o cliente Prisma. Nenhuma action ou componente o acessa |
| **Validação dupla** | Cliente valida para experiência; servidor valida para correção. A do servidor é a que decide |

---

## 5. Fronteiras de responsabilidade

| Camada | Pode | Não pode |
| ------ | ---- | -------- |
| Apresentação | Renderizar, coletar entrada, chamar actions | Acessar banco, decidir autorização, calcular valor |
| Orquestração | Autorizar, validar, coordenar, persistir, auditar | Conter cálculo de negócio, acessar Prisma diretamente |
| Domínio | Calcular, decidir, validar regra | Acessar banco, ler relógio, produzir efeito colateral |
| Dados | Consultar e gravar via Prisma | Conter regra de negócio, realizar aritmética monetária |
