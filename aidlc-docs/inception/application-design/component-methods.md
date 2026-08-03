# Métodos dos Componentes

**Estágio**: INCEPTION — Application Design
**Gerado em**: 2026-07-31T19:04:51Z

> **Escopo**: assinaturas, propósito e tipos de entrada e saída.
> As **regras de negócio detalhadas** de cada método pertencem a Functional Design, executado
> por unidade na fase de Construction.

**Legenda de pureza**
`🟢 Pura` — sem I/O, determinística. Candidata a teste de propriedade (PBT).
`🔵 Dados` — acessa o banco. Sem regra de negócio.
`🟠 Orquestração` — autoriza, coordena, persiste.

---

## C-01 — Dinheiro · `lib/dominio/dinheiro.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `somar` | `(valores: Centavos[]) => Centavos` | 🟢 | Agrega uma lista de valores monetários |
| `subtrair` | `(a: Centavos, b: Centavos) => Centavos` | 🟢 | Diferença entre dois valores |
| `formatarBRL` | `(valor: Centavos) => string` | 🟢 | Converte para exibição em real |
| `paraCentavos` | `(entrada: string) => Centavos \| null` | 🟢 | Converte entrada do usuário; `null` se inválida |
| `ehZero` | `(valor: Centavos) => boolean` | 🟢 | Identifica valor nulo, base para a regra de isenção |

**Propriedades testáveis (PBT-03)**: `somar` é comutativa e associativa; `somar([])` é zero;
`paraCentavos` seguido de `formatarBRL` preserva o valor para toda entrada válida (PBT-02,
round-trip).

---

## C-02 — Calendário · `lib/dominio/calendario.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `diaDaSemanaDe` | `(data: Date) => DiaSemana` | 🟢 | Dia da semana no fuso da escola |
| `venceEm` | `(diaVencimento: number, referencia: Date) => boolean` | 🟢 | Indica se a matrícula vence na data de referência |
| `resolverDiaDoMes` | `(dia: number, mes: Mes) => Date` | 🟢 | Ajusta dia inexistente para o último dia do mês |
| `limitesDoPeriodo` | `(periodo: Periodo) => { inicio: Date, fim: Date }` | 🟢 | Converte a seleção de período em intervalo |
| `mesDeReferencia` | `(data: Date) => Mes` | 🟢 | Mês de referência de uma data |

> Nenhum método lê o relógio. Quem precisa de "agora" injeta a data — isso torna todo cálculo
> temporal determinístico e testável.

---

## C-03 — Acesso · `lib/auth.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `autenticar` | `(email: string, senha: string) => Promise<Sessao \| null>` | 🟠 | Valida credenciais e cria sessão |
| `encerrarSessao` | `() => Promise<void>` | 🟠 | Invalida a sessão corrente |
| `requireUsuario` | `() => Promise<Usuario>` | 🟠 | Exige autenticação; interrompe se ausente |
| `requireDono` | `() => Promise<Usuario>` | 🟠 | Exige papel `DONO`; interrompe caso contrário |
| `requireProfessor` | `() => Promise<Usuario>` | 🟠 | Exige papel `PROFESSOR` |
| `professorRespondePor` | `(usuarioId: string, turmaId: string) => Promise<boolean>` | 🔵 | Verifica se a turma está sob responsabilidade do professor |
| `registrarTentativa` | `(email: string, sucesso: boolean) => Promise<void>` | 🔵 | Alimenta a proteção contra tentativas repetidas |

**Conformidade**: SECURITY-08, SECURITY-12. As guardas são chamadas **dentro de cada operação**,
não apenas no middleware.

---

## C-04 — Auditoria · `lib/db/auditoria.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `registrarEventoAcesso` | `(evento: EventoAcesso) => Promise<void>` | 🔵 | Entrada, falha de autenticação, acesso negado |
| `registrarAlteracao` | `(alteracao: RegistroAlteracao) => Promise<void>` | 🔵 | Autor, data/hora e alvo de lançamentos e matrículas |
| `consultarPorAlvo` | `(alvo: Alvo) => Promise<RegistroAlteracao[]>` | 🔵 | Leitura do histórico de um registro |

> Não existe método de alteração nem de remoção. A ausência é a garantia do SECURITY-14.

---

## C-05 — Alunos

### Domínio · `lib/dominio/aluno.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `ehMenorDeIdade` | `(nascimento: Date, referencia: Date) => boolean` | 🟢 | Determina menoridade na data de referência |
| `exigeResponsavel` | `(nascimento: Date, referencia: Date) => boolean` | 🟢 | Traduz a menoridade em obrigatoriedade de responsável |
| `podeSerExcluido` | `(temHistoricoFinanceiro: boolean) => boolean` | 🟢 | Bloqueia exclusão definitiva com histórico |

### Dados · `lib/db/alunos.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `criar` | `(dados: AlunoInput, autor: string) => Promise<Aluno>` | 🔵 | Persiste novo aluno |
| `atualizar` | `(id: string, dados: AlunoInput, autor: string) => Promise<Aluno>` | 🔵 | Atualiza cadastro |
| `inativar` | `(id: string, autor: string) => Promise<void>` | 🔵 | Marca como inativo |
| `porId` | `(id: string) => Promise<Aluno \| null>` | 🔵 | Busca completa, exclusiva do dono |
| `buscarPorNome` | `(termo: string) => Promise<Aluno[]>` | 🔵 | Busca textual |
| `temHistoricoFinanceiro` | `(id: string) => Promise<boolean>` | 🔵 | Alimenta `podeSerExcluido` |

### Orquestração · `lib/actions/alunos.ts`

| Método | Assinatura | Propósito |
| ------ | ---------- | --------- |
| `cadastrarAluno` | `(form: FormData) => Promise<ActionResult<Aluno>>` | Autoriza, valida, aplica regra de responsável, persiste, audita |
| `editarAluno` | `(id: string, form: FormData) => Promise<ActionResult<Aluno>>` | Idem, sobre aluno existente |
| `inativarAluno` | `(id: string) => Promise<ActionResult>` | Inativa e audita |

---

## C-06 — Turmas

### Domínio · `lib/dominio/turma.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `precoPara` | `(tabela: TabelaPrecos, quantidadeDias: number) => Centavos \| null` | 🟢 | Resolve o preço da quantidade de dias; `null` se não definido |
| `tabelaCobreDias` | `(tabela: TabelaPrecos, diasDaTurma: DiaSemana[]) => boolean` | 🟢 | Verifica se a tabela cobre toda quantidade possível |
| `diasValidos` | `(dias: DiaSemana[]) => boolean` | 🟢 | Verifica de 1 a 7 dias, sem repetição |

> `precoPara` **não** impõe proporcionalidade: 2 dias pode custar menos que o dobro de 1 dia.

### Dados · `lib/db/turmas.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `criar` | `(dados: TurmaInput, autor: string) => Promise<Turma>` | 🔵 | Persiste turma com dias e tabela de preços |
| `atualizar` | `(id: string, dados: TurmaInput, autor: string) => Promise<Turma>` | 🔵 | Atualiza turma |
| `inativar` | `(id: string, autor: string) => Promise<void>` | 🔵 | Marca como inativa |
| `porId` | `(id: string) => Promise<Turma \| null>` | 🔵 | Busca completa |
| `listarAtivas` | `() => Promise<Turma[]>` | 🔵 | Turmas disponíveis para matrícula |

### Orquestração · `lib/actions/turmas.ts`

| Método | Assinatura | Propósito |
| ------ | ---------- | --------- |
| `cadastrarTurma` | `(form: FormData) => Promise<ActionResult<Turma>>` | Autoriza, valida dias e tabela, persiste |
| `editarTurma` | `(id: string, form: FormData) => Promise<ActionResult<Turma>>` | Idem |
| `definirTabelaPrecos` | `(turmaId: string, form: FormData) => Promise<ActionResult>` | Define ou altera a tabela de preços |
| `inativarTurma` | `(id: string) => Promise<ActionResult>` | Inativa turma |

---

## C-07 — Matrículas

### Domínio · `lib/dominio/matricula.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `diasPertencemATurma` | `(escolhidos: DiaSemana[], daTurma: DiaSemana[]) => boolean` | 🟢 | Impede escolher dia que a turma não oferece |
| `valorSugerido` | `(tabela: TabelaPrecos, dias: DiaSemana[]) => Centavos \| null` | 🟢 | Deriva o valor a partir da quantidade de dias |
| `ehIsenta` | `(valorMensal: Centavos) => boolean` | 🟢 | Valor zero significa bolsa integral |
| `treinaNoDia` | `(matricula: Matricula, dia: DiaSemana) => boolean` | 🟢 | Base da lista de chamada (INV-01) |
| `valorValido` | `(valor: Centavos) => boolean` | 🟢 | Valor nunca negativo |

### Dados · `lib/db/matriculas.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `criar` | `(dados: MatriculaInput, autor: string) => Promise<Matricula>` | 🔵 | Persiste matrícula e seus dias |
| `ajustarValor` | `(id: string, valor: Centavos, autor: string) => Promise<void>` | 🔵 | Aplica desconto ou bolsa |
| `encerrar` | `(id: string, autor: string) => Promise<void>` | 🔵 | Encerra preservando histórico |
| `porId` | `(id: string) => Promise<Matricula \| null>` | 🔵 | Busca completa |
| `ativasDoAluno` | `(alunoId: string) => Promise<Matricula[]>` | 🔵 | Suporta múltiplas matrículas por aluno |
| `ativasDaTurma` | `(turmaId: string) => Promise<Matricula[]>` | 🔵 | Base para relatórios da turma |

### Orquestração · `lib/actions/matriculas.ts`

| Método | Assinatura | Propósito |
| ------ | ---------- | --------- |
| `matricular` | `(form: FormData) => Promise<ActionResult<Matricula>>` | Valida dias contra a turma, sugere valor, grava vencimento, audita |
| `ajustarValorMatricula` | `(id: string, form: FormData) => Promise<ActionResult>` | Aplica desconto ou bolsa integral |
| `registrarTaxaMatricula` | `(form: FormData) => Promise<ActionResult>` | Registra a taxa de entrada |
| `encerrarMatricula` | `(id: string) => Promise<ActionResult>` | Encerra e audita |

---

## C-08 — Aula do Dia · `lib/db/professor/aula-do-dia.ts`

> ⚠️ **Módulo restrito.** Estas são as **únicas** consultas alcançáveis pelo papel `PROFESSOR`.
> Toda projeção é fixa e mínima.

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `turmasDoProfessorNoDia` | `(professorId: string, dia: DiaSemana) => Promise<TurmaResumo[]>` | 🔵 | Turmas do professor com aula naquele dia |
| `alunosDaAula` | `(professorId: string, turmaId: string, dia: DiaSemana) => Promise<AlunoNome[]>` | 🔵 | Lista da aula, restrita à turma do professor |

**Tipos de retorno, deliberadamente mínimos**

```typescript
type TurmaResumo = { id: string; nome: string; horario: string }
type AlunoNome   = { id: string; nome: string }
```

Nenhum dos dois tipo carrega telefone, CPF, nascimento, responsável ou valor. Um campo novo no
cadastro de aluno **não** aparece aqui sem alteração explícita deste arquivo (INV-06).

`alunosDaAula` recebe `professorId` como primeiro parâmetro e filtra por ele — a autorização é
parte da consulta, não uma verificação anterior que se possa esquecer.

---

## C-09 — Receitas

### Domínio · `lib/dominio/pagamento.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `estaPagaNoMes` | `(pagamentos: Pagamento[], mes: Mes) => boolean` | 🟢 | Situação da matrícula no mês de referência |
| `mesesEmAberto` | `(matricula: Matricula, pagamentos: Pagamento[], ate: Mes) => Mes[]` | 🟢 | Meses vencidos sem pagamento |
| `totalRecebido` | `(pagamentos: Pagamento[]) => Centavos` | 🟢 | Soma dos valores efetivamente pagos |

### Dados · `lib/db/pagamentos.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `registrar` | `(dados: PagamentoInput, autor: string) => Promise<Pagamento>` | 🔵 | Persiste pagamento com autor e data |
| `daMatricula` | `(matriculaId: string) => Promise<Pagamento[]>` | 🔵 | Pagamentos de uma matrícula |
| `doAluno` | `(alunoId: string) => Promise<Pagamento[]>` | 🔵 | Histórico completo, inclusive de matrículas encerradas |
| `doPeriodo` | `(inicio: Date, fim: Date) => Promise<Pagamento[]>` | 🔵 | Base dos relatórios |

### Orquestração · `lib/actions/pagamentos.ts`

| Método | Assinatura | Propósito |
| ------ | ---------- | --------- |
| `lancarPagamento` | `(form: FormData) => Promise<ActionResult>` | Fluxo mais curto do produto — máximo de 3 toques (RNF-02) |

---

## C-10 — Despesas

| Método | Camada | Assinatura | Propósito |
| ------ | ------ | ---------- | --------- |
| `registrar` | 🔵 | `(dados: DespesaInput, autor: string) => Promise<Despesa>` | Persiste despesa |
| `atualizar` | 🔵 | `(id: string, dados: DespesaInput, autor: string) => Promise<Despesa>` | Edita despesa |
| `remover` | 🔵 | `(id: string, autor: string) => Promise<void>` | Remove despesa |
| `doPeriodo` | 🔵 | `(inicio: Date, fim: Date) => Promise<Despesa[]>` | Base do resultado |
| `listarCategorias` | 🔵 | `() => Promise<Categoria[]>` | Lista fixa mais as criadas |
| `criarCategoria` | 🔵 | `(nome: string, autor: string) => Promise<Categoria>` | Nova categoria |
| `lancarDespesa` | 🟠 | `(form: FormData) => Promise<ActionResult>` | Autoriza, valida, persiste |

---

## C-11 — Cobrança

### Domínio · `lib/dominio/cobranca.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `destinatarioDoAviso` | `(aluno: Aluno, referencia: Date) => Contato \| null` | 🟢 | Responsável, se menor; o próprio aluno, caso contrário |
| `montarMensagem` | `(dados: DadosCobranca) => string` | 🟢 | Texto da cobrança a partir do modelo |
| `montarUrlWhatsApp` | `(contato: Contato, mensagem: string) => string` | 🟢 | URL `wa.me` com a mensagem codificada |
| `deveCobrar` | `(matricula: Matricula) => boolean` | 🟢 | Exclui matrícula isenta e encerrada |

### Dados · `lib/db/cobranca.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `vencimentosDoDia` | `(referencia: Date) => Promise<MatriculaComContato[]>` | 🔵 | Matrículas ativas que vencem na data |

> Não há método para registrar envio. Abrir o WhatsApp não prova que a mensagem foi enviada;
> gravar isso produziria dado falso no controle de cobrança.

**Propriedade testável (PBT-02)**: `montarUrlWhatsApp` produz URL cuja decodificação devolve a
mensagem original, para qualquer texto — inclusive com acento, emoji e quebra de linha.

---

## C-12 — Relatórios

### Domínio · `lib/dominio/relatorios.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `receitaPorTurma` | `(pagamentos: PagamentoAgrupado[]) => ReceitaTurma[]` | 🟢 | Soma o recebido por turma |
| `resultadoDoPeriodo` | `(receita: Centavos, despesa: Centavos) => Resultado` | 🟢 | Receita menos despesa |
| `inadimplentes` | `(matriculas: Matricula[], pagamentos: Pagamento[], ate: Mes) => Pendencia[]` | 🟢 | Matrículas com mês vencido em aberto |
| `contarIsentos` | `(matriculas: Matricula[]) => number` | 🟢 | Quantidade de bolsas integrais |
| `compararMeses` | `(a: Apuracao, b: Apuracao) => Comparacao` | 🟢 | Comparação entre dois meses |

### Dados · `lib/db/relatorios.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `pagamentosAgrupadosPorTurma` | `(inicio: Date, fim: Date) => Promise<PagamentoAgrupado[]>` | 🔵 | Banco filtra e agrupa; **não** soma valores |
| `despesasDoPeriodo` | `(inicio: Date, fim: Date) => Promise<Despesa[]>` | 🔵 | Despesas do intervalo |
| `matriculasAtivasNoPeriodo` | `(inicio: Date, fim: Date) => Promise<Matricula[]>` | 🔵 | Base da inadimplência |

> **Divisão Q7=C**: as consultas devolvem lançamentos agrupados, sem realizar aritmética
> monetária. Toda soma acontece no domínio, em função pura, onde o INV-04 é garantido e onde os
> testes exigidos pelo RNF-07 e pelo PBT-03 conseguem alcançar.

---

## C-13 — Unidades *(acrescentado em 31/07/2026)*

### Domínio · `lib/dominio/unidade.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `usuarioAlcancaUnidade` | `(unidadesDoUsuario: string[], alvo: string) => boolean` | 🟢 | Decide se o usuário pode operar na unidade |
| `resolverUnidadeAtiva` | `(unidadesDoUsuario: string[], escolhida?: string) => string \| null` | 🟢 | Unidade ativa. Com uma única unidade, resolve sem escolha (RF-58) |
| `exigeSelecaoDeUnidade` | `(unidadesDoUsuario: string[]) => boolean` | 🟢 | Falso quando há apenas uma — base para ocultar o conceito na interface |

### Dados · `lib/db/unidades.ts`

| Método | Assinatura | Pureza | Propósito |
| ------ | ---------- | :----: | --------- |
| `criar` | `(dados: UnidadeInput, autor: string) => Promise<Unidade>` | 🔵 | Persiste unidade |
| `atualizar` | `(id: string, dados: UnidadeInput, autor: string) => Promise<Unidade>` | 🔵 | Edita unidade |
| `inativar` | `(id: string, autor: string) => Promise<void>` | 🔵 | Inativa, preservando histórico |
| `listarAtivas` | `() => Promise<Unidade[]>` | 🔵 | Unidades disponíveis |
| `doUsuario` | `(usuarioId: string) => Promise<Unidade[]>` | 🔵 | Unidades às quais o usuário está vinculado |
| `vincularUsuario` | `(usuarioId: string, unidadeId: string, autor: string) => Promise<void>` | 🔵 | Cria o vínculo |
| `desvincularUsuario` | `(usuarioId: string, unidadeId: string, autor: string) => Promise<void>` | 🔵 | Remove o vínculo |

### Orquestração · `lib/actions/unidades.ts`

| Método | Assinatura | Propósito |
| ------ | ---------- | --------- |
| `cadastrarUnidade` | `(form: FormData) => Promise<ActionResult<Unidade>>` | Autoriza, valida, persiste, audita |
| `editarUnidade` | `(id: string, form: FormData) => Promise<ActionResult>` | Idem |
| `alternarUnidadeAtiva` | `(unidadeId: string) => Promise<ActionResult>` | Troca a unidade ativa da sessão |
| `definirUnidadesDoUsuario` | `(usuarioId: string, form: FormData) => Promise<ActionResult>` | Define em quais unidades o usuário atua |

### Impacto nas assinaturas existentes

Toda consulta operacional de C-05 a C-12 passa a receber o escopo de unidade. O escopo vem da
guarda de acesso, **não** como parâmetro opcional — uma consulta sem unidade não deve compilar.

```typescript
// antes
listarAlunos(): Promise<Aluno[]>

// depois
listarAlunos(escopo: EscopoUnidade): Promise<Aluno[]>
```

`EscopoUnidade` é produzido exclusivamente pelas guardas (`requireDono`, `requireProfessor`).
Não existe construtor público — é a mesma técnica da allow list do professor: **impossibilitar
o erro em vez de proibi-lo**.

---

## Resumo de pureza

| Camada | Métodos | Testável por propriedade |
| ------ | ------: | :----------------------: |
| 🟢 Domínio (puro) | 31 | ✅ Sim |
| 🔵 Dados | 30 | Teste de integração |
| 🟠 Orquestração | 14 | Teste end-to-end |

Os 31 métodos puros concentram **toda** a regra de negócio e **todo** o cálculo monetário do
sistema. É neles que os testes obrigatórios do RNF-07, RNF-21 e da extensão PBT incidem.
