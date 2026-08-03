# Componentes — Sistema de Gestão da Escola de Vôlei UP

**Estágio**: INCEPTION — Application Design
**Gerado em**: 2026-07-31T19:04:51Z

**Decisões aplicadas**: Q1=C (camadas no topo, domínios dentro) · Q2=B (camada de domínio
pura) · Q3=B (módulo de leitura separado para o professor) · Q4=A (tabela própria para os
dias) · Q5=C (erro esperado como retorno, inesperado como exceção) · Q6=A (mensagem de
cobrança como função pura) · Q7=C (banco filtra e agrupa, domínio calcula)

---

## 1. Arquitetura em camadas

```text
+-------------------------------------------------------------+
|  APRESENTACAO            app/(app)/**  ·  components/**      |
|  Renderiza. Nao contem regra de negocio nem acesso a dados.  |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|  ORQUESTRACAO            lib/actions/**                      |
|  Autoriza, valida, busca dados, chama o dominio, persiste.   |
+-------------------------------------------------------------+
              |                            |
              v                            v
+---------------------------+  +------------------------------+
|  DOMINIO   lib/dominio/** |  |  DADOS      lib/db/**        |
|  Funcoes puras. Sem I/O.  |  |  Unica fronteira com Prisma. |
|  Calculo e regra.         |  |  Sem regra de negocio.       |
+---------------------------+  +------------------------------+
```

**Regra estrutural**: a camada de domínio não conhece o banco, e a camada de dados não conhece
regra de negócio. A orquestração é o único ponto que enxerga as duas.

---

## 2. Componentes de núcleo (kernel)

Componentes transversais, usados por todos os demais.

### C-01 — Dinheiro

**Camada**: Domínio · **Pureza**: 100% puro
**Módulo**: `lib/dominio/dinheiro.ts`
**Garante**: **INV-04** — dinheiro é inteiro em centavos

**Responsabilidades**
- Definir o tipo `Centavos` como inteiro
- Somar, subtrair e agregar valores monetários
- Formatar para exibição em real brasileiro
- Converter entrada do usuário (texto) para centavos

**Interface exposta**: operações aritméticas e de formatação. **Não** expõe conversão para
ponto flutuante — a ausência dessa função é deliberada e é o que sustenta o invariante.

**Histórias**: US-08, US-10, US-11, US-14, US-15, US-17

---

### C-02 — Calendário

**Camada**: Domínio · **Pureza**: puro, recebe a data de referência como parâmetro
**Módulo**: `lib/dominio/calendario.ts`
**Garante**: **INV-05** — fuso `America/Sao_Paulo`

**Responsabilidades**
- Determinar o dia da semana de uma data no fuso da escola
- Determinar se uma data de vencimento cai em um dia de referência
- Resolver o dia de vencimento de um mês quando o dia não existe naquele mês (ex.: dia 31 em fevereiro)
- Definir os limites de um período de relatório

**Interface exposta**: funções que recebem data explícita. **Não** expõe leitura direta do
relógio — quem precisa de "agora" injeta a data, o que torna todo cálculo temporal testável e
determinístico.

**Histórias**: US-13, US-16, US-17, US-18

---

### C-03 — Acesso

**Camada**: Orquestração e Dados · **Módulo**: `lib/auth.ts`, `lib/db/professor/`
**Garante**: **INV-06** — allow list do professor

**Responsabilidades**
- Autenticar por e-mail e senha
- Gerenciar sessão e seu encerramento
- Aplicar proteção contra tentativas repetidas
- Expor as guardas de papel: `requireDono()`, `requireProfessor()`, `requireUsuario()`
- Delimitar o conjunto fechado de consultas acessíveis ao papel `PROFESSOR`

**Interface exposta**: guardas que retornam o usuário autenticado ou interrompem a operação.
Nenhum caminho da aplicação acessa dado protegido sem passar por uma guarda.

**Conformidade**: SECURITY-08, SECURITY-11 (isolamento da lógica crítica), SECURITY-12
**Histórias**: US-01, US-02, US-03

---

### C-04 — Auditoria

**Camada**: Orquestração e Dados · **Módulo**: `lib/db/auditoria.ts`

**Responsabilidades**
- Registrar autor e data/hora em lançamento financeiro e em matrícula
- Registrar eventos de autenticação: entrada, falha e acesso negado
- Garantir que o registro é apenas de escrita — a aplicação não altera nem apaga

**Interface exposta**: operações de registro. Nenhuma operação de alteração ou remoção existe,
por construção (SECURITY-14).

**Conformidade**: SECURITY-13, SECURITY-14
**Histórias**: US-20

---

### C-13 — Unidades *(acrescentado em 31/07/2026)*

**Camada**: Domínio + Dados + Orquestração
**Módulos**: `lib/dominio/unidade.ts`, `lib/db/unidades.ts`, `lib/actions/unidades.ts`
**Garante**: **INV-08** — todo dado operacional pertence a exatamente uma unidade

**Responsabilidades**
- Manter o cadastro de unidades da escola
- Vincular usuários a uma ou mais unidades
- Resolver a unidade ativa da sessão
- Fornecer o escopo de unidade que toda consulta operacional deve aplicar
- Ocultar completamente o conceito quando existir apenas uma unidade (RF-58)

**Interface exposta**: a resolução do escopo de unidade é exposta como parte das guardas de
acesso, não como parâmetro opcional. Uma consulta operacional sem escopo de unidade não deve
ser expressável.

**Nota de arquitetura**: este componente é de **núcleo**, não de domínio derivado, apesar da
posição nesta seção. Todos os componentes de C-05 a C-12 passam a depender dele. Por isso é
construído na U1 — deixá-lo para depois exigiria migrar dados reais de produção.

**Histórias**: US-21

---

## 3. Componentes de domínio

### C-05 — Alunos

**Camada**: Domínio + Dados + Orquestração
**Módulos**: `lib/dominio/aluno.ts`, `lib/db/alunos.ts`, `lib/actions/alunos.ts`, `lib/schemas/aluno.ts`

**Responsabilidades**
- Manter o cadastro de alunos e de seus responsáveis
- Determinar se um aluno é menor de idade a partir da data de nascimento
- Exigir dados do responsável quando o aluno for menor de 18 anos
- Inativar aluno preservando o histórico
- Impedir exclusão definitiva quando houver histórico financeiro

**Parte pura**: a regra de menoridade e a exigência condicional de responsável são funções
puras — recebem data de nascimento e dados, devolvem veredito.

**Histórias**: US-04, US-05, US-06

---

### C-06 — Turmas

**Camada**: Domínio + Dados + Orquestração
**Módulos**: `lib/dominio/turma.ts`, `lib/db/turmas.ts`, `lib/actions/turmas.ts`, `lib/schemas/turma.ts`

**Responsabilidades**
- Manter o cadastro de turmas, com nível, horário e professor responsável
- Definir os dias da semana em que a turma funciona (de 1 a 7)
- Manter a tabela de preços por quantidade de dias contratados
- Resolver o preço correspondente a uma quantidade de dias
- Inativar turma preservando o histórico

**Parte pura**: a resolução de preço por quantidade de dias é função pura sobre a tabela da
turma. Não impõe proporcionalidade — 2 dias não precisa ser o dobro de 1 dia.

**Histórias**: US-07, US-08

---

### C-07 — Matrículas

**Camada**: Domínio + Dados + Orquestração
**Módulos**: `lib/dominio/matricula.ts`, `lib/db/matriculas.ts`, `lib/actions/matriculas.ts`, `lib/schemas/matricula.ts`
**Garante**: **INV-01**, **INV-02**, **INV-03**

> **Componente central do sistema.** Dele derivam a lista de chamada, a cobrança, a
> inadimplência e os relatórios.

**Responsabilidades**
- Vincular aluno e turma, registrando o subconjunto de dias escolhido (INV-01)
- Validar que todo dia escolhido existe na turma
- Guardar o valor mensal acordado, próprio da matrícula (INV-02)
- Guardar o dia de vencimento mensal, próprio da matrícula (INV-03)
- Sugerir o valor a partir da tabela da turma, permitindo ajuste para desconto ou bolsa
- Reconhecer matrícula de valor zero como isenta
- Permitir múltiplas matrículas ativas do mesmo aluno, em turmas distintas
- Encerrar matrícula preservando o histórico

**Parte pura**: validação dos dias contra a turma, cálculo do valor sugerido e classificação de
isenção são funções puras.

**Histórias**: US-09, US-10, US-11, US-12

---

### C-08 — Aula do Dia

**Camada**: Dados (leitura restrita) + Apresentação
**Módulos**: `lib/db/professor/aula-do-dia.ts`, `lib/db/turmas.ts`
**Garante**: **INV-01**, **INV-05**, **INV-06**

**Responsabilidades**
- Derivar a lista de alunos de uma turma para um dia específico da semana
- Excluir alunos e matrículas inativos
- Restringir o professor às turmas sob sua responsabilidade
- Devolver exclusivamente identificador e nome do aluno

**Nota de arquitetura**: este é o único componente cujas consultas são acessíveis ao papel
`PROFESSOR`, e vive no módulo restrito `lib/db/professor/`. Nenhuma consulta fora desse módulo
é alcançável por ele. Um campo novo adicionado ao cadastro de aluno permanece invisível ao
professor sem que ninguém precise se lembrar disso.

**Histórias**: US-13

---

### C-09 — Receitas

**Camada**: Domínio + Dados + Orquestração
**Módulos**: `lib/dominio/pagamento.ts`, `lib/db/pagamentos.ts`, `lib/actions/pagamentos.ts`, `lib/schemas/pagamento.ts`

**Responsabilidades**
- Registrar pagamento de mensalidade, vinculado a uma matrícula e a um mês de referência
- Registrar a taxa de matrícula, de forma distinta das mensalidades
- Determinar a situação de pagamento de uma matrícula em um mês de referência
- Expor o histórico de pagamentos de um aluno

**Parte pura**: a determinação de "esta matrícula está paga neste mês" é função pura sobre a
lista de pagamentos.

**Conformidade**: SECURITY-13 (todo lançamento registra autor e data)
**Histórias**: US-06, US-11, US-14

---

### C-10 — Despesas

**Camada**: Dados + Orquestração
**Módulos**: `lib/db/despesas.ts`, `lib/actions/despesas.ts`, `lib/schemas/despesa.ts`

**Responsabilidades**
- Registrar despesas com descrição, valor, data e categoria
- Manter as categorias de despesa, com lista inicial e criação de novas

**Histórias**: US-15

---

### C-11 — Cobrança

**Camada**: Domínio + Dados + Orquestração
**Módulos**: `lib/dominio/cobranca.ts`, `lib/db/cobranca.ts`
**Garante**: **INV-05**

**Responsabilidades**
- Identificar as matrículas cujo vencimento cai no dia de referência
- Excluir matrículas isentas da relação de vencimentos
- Determinar o destinatário do aviso: responsável, para menor de 18; o próprio aluno, caso contrário
- Montar o texto da mensagem de cobrança e a URL `wa.me` correspondente

**Parte pura**: a montagem da mensagem e da URL é integralmente pura, sem efeito colateral.
O sistema **não** registra que o aviso foi enviado — abrir o WhatsApp não prova envio, e
registrar isso produziria dado falso no controle de cobrança.

**Histórias**: US-16

---

### C-12 — Relatórios

**Camada**: Domínio + Dados
**Módulos**: `lib/dominio/relatorios.ts`, `lib/db/relatorios.ts`
**Garante**: **INV-04**, **INV-07**

**Responsabilidades**
- Apurar a receita por turma em um período
- Apurar o resultado do período: receita total menos despesas
- Apurar a situação de inadimplência por matrícula e mês de referência
- Contabilizar a quantidade de alunos isentos
- Suportar três recortes: mês fechado, intervalo personalizado e comparação entre meses

**Divisão de trabalho (Q7=C)**: o banco filtra por período e agrupa por turma; a soma dos
valores monetários acontece na camada de domínio, onde é pura, testável por propriedade e
onde o INV-04 vale em um lugar só.

**Nota sobre INV-07**: os relatórios consideram exclusivamente os lançamentos existentes no
sistema. Não há tentativa de reconstruir períodos anteriores à data de corte.

**Histórias**: US-17, US-18

---

## 4. Responsabilidade pelos invariantes

| Invariante | Componente responsável | Como é garantido |
| ---------- | ---------------------- | ---------------- |
| INV-01 Matrícula é aluno × turma × dias | C-07 Matrículas, C-08 Aula do Dia | Tabela própria de dias (Q4=A); a lista deriva de junção por turma e dia |
| INV-02 Valor pertence à matrícula | C-07 Matrículas | Valor é coluna da matrícula, não do aluno nem da turma |
| INV-03 Vencimento pertence à matrícula | C-07 Matrículas | Dia de vencimento é coluna da matrícula |
| INV-04 Dinheiro em centavos | C-01 Dinheiro | Tipo dedicado; ausência deliberada de conversão para decimal |
| INV-05 Fuso America/Sao_Paulo | C-02 Calendário | Único componente que resolve dia da semana e vencimento |
| INV-06 Allow list do professor | C-03 Acesso, C-08 Aula do Dia | Módulo `lib/db/professor/` como conjunto fechado de consultas com projeção mínima |
| INV-07 Data de corte | C-12 Relatórios | Apuração exclusivamente sobre lançamentos do sistema |
| INV-08 Escopo por unidade | C-13 Unidades | Escopo exposto pelas guardas; consulta operacional sem unidade não é expressável |

✅ Todos os 8 invariantes têm componente responsável identificado.

---

## 5. Rastreabilidade componente × história

| Componente | Histórias |
| ---------- | --------- |
| C-01 Dinheiro | US-08, US-10, US-11, US-14, US-15, US-17 |
| C-02 Calendário | US-13, US-16, US-17, US-18 |
| C-03 Acesso | US-01, US-02, US-03 |
| C-04 Auditoria | US-20 |
| C-05 Alunos | US-04, US-05, US-06 |
| C-06 Turmas | US-07, US-08 |
| C-07 Matrículas | US-09, US-10, US-11, US-12 |
| C-08 Aula do Dia | US-13 |
| C-09 Receitas | US-06, US-11, US-14 |
| C-10 Despesas | US-15 |
| C-11 Cobrança | US-16 |
| C-12 Relatórios | US-17, US-18 |
| Apresentação (transversal) | US-19 |

✅ Todo componente rastreia a pelo menos uma história. ✅ Todas as 20 histórias têm componente.
