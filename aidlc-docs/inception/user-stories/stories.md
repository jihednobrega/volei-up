# User Stories — Sistema de Gestão da Escola de Vôlei UP

**Estágio**: INCEPTION — User Stories, Parte 2
**Gerado em**: 2026-07-31T19:04:51Z
**Metodologia aprovada**: fatiamento por funcionalidade · granularidade média · critérios
híbridos (Gherkin quando houver regra condicional, cálculo monetário ou restrição de acesso) ·
prioridade binária · IDs de requisito em cada história

**Total**: 20 histórias · 8 críticas · cobertura de RF-01 a RF-51

---

## Índice

| Grupo | Histórias |
| ----- | --------- |
| 1. Acesso e usuários | US-01, US-02, US-03 |
| 2. Alunos | US-04, US-05, US-06 |
| 3. Turmas | US-07, US-08 |
| 4. Matrícula | US-09, US-10, US-11, US-12 |
| 5. Aula do dia | US-13 |
| 6. Receitas | US-14 |
| 7. Despesas | US-15 |
| 8. Cobrança | US-16 |
| 9. Relatórios | US-17, US-18 |
| 10. Tela inicial | US-19 |
| 11. Auditoria | US-20 |

---

# Grupo 1 — Acesso e usuários

## US-01 — Entrar no sistema

**Persona**: Dono, Professor · **Criticidade**: 🔴 Crítica
**Atende**: RF-01, RF-06, RF-07

> Como **usuário do sistema**, quero **entrar com meu e-mail e senha**, para **acessar apenas o
> que me diz respeito**.

### Critérios de aceite

```gherkin
Cenário: Entrada com credenciais válidas
  Dado que sou um usuário cadastrado e ativo
  Quando informo meu e-mail e senha corretos
  Então sou levado à tela inicial do meu perfil
  E minha sessão fica ativa por um período definido

Cenário: Entrada com credenciais inválidas
  Dado que informo uma senha incorreta
  Quando tento entrar
  Então recebo uma mensagem genérica de credenciais inválidas
  E a mensagem não revela se o e-mail existe no sistema

Cenário: Proteção contra tentativas repetidas
  Dado que houve tentativas de entrada malsucedidas em sequência para a mesma conta
  Quando ocorre mais uma tentativa
  Então o sistema aplica bloqueio temporário ou atraso progressivo
  E a tentativa é registrada

Cenário: Encerramento de sessão
  Dado que estou autenticado
  Quando saio pelo botão de sair, ou minha sessão expira
  Então perco o acesso a qualquer tela protegida
  E sou levado à tela de entrada
```

---

## US-02 — Gerenciar os usuários professores

**Persona**: Dono · **Criticidade**: ⚪ Não crítica
**Atende**: RF-02, RF-03

> Como **dono**, quero **cadastrar, editar e desativar os acessos dos professores**, para
> **controlar quem entra no sistema**.

### Critérios de aceite

```gherkin
Cenário: Papel atribuído na criação
  Dado que cadastro um novo usuário professor
  Quando o acesso é criado
  Então ele recebe o papel PROFESSOR
  E não consegue acessar nenhuma tela restrita ao DONO
```

- [ ] O dono consegue cadastrar um professor informando nome, e-mail e senha inicial
- [ ] O dono consegue editar os dados de um professor
- [ ] O dono consegue desativar o acesso de um professor sem apagar o registro
- [ ] Um professor desativado não consegue entrar no sistema
- [ ] O professor não tem acesso à tela de gerenciamento de usuários

---

## US-03 — Restringir o acesso do professor

**Persona**: Professor (afeta o Responsável) · **Criticidade**: 🔴 Crítica
**Atende**: RF-04, RF-05 · **Invariante**: INV-06

> Como **dono**, quero que **o professor veja apenas o nome dos alunos das turmas dele**, para
> **proteger os dados pessoais das famílias e cumprir a LGPD**.

### Critérios de aceite

```gherkin
Cenário: Professor vê apenas os campos liberados
  Dado que estou autenticado como PROFESSOR
  Quando consulto qualquer lista de alunos
  Então vejo somente o nome do aluno e a turma
  E não vejo telefone, CPF, data de nascimento, dados de responsável nem qualquer valor

Cenário: A restrição vale na resposta do servidor, não só na tela
  Dado que estou autenticado como PROFESSOR
  Quando qualquer dado de aluno é retornado pelo servidor
  Então a resposta não contém nenhum campo além de identificador, nome e turma
  E isso vale mesmo que a interface não exiba o campo

Cenário: Professor não acessa turma de outro professor
  Dado que estou autenticado como PROFESSOR
  E existe uma turma cujo responsável é outro professor
  Quando tento acessar essa turma, inclusive informando seu identificador diretamente
  Então o acesso é negado
  E a tentativa é registrada

Cenário: Professor não acessa área financeira
  Dado que estou autenticado como PROFESSOR
  Quando tento acessar qualquer tela ou operação de pagamento, despesa ou relatório
  Então o acesso é negado pelo servidor
```

> **Nota de implementação**: a regra é uma *allow list* — o padrão é negar e apenas os campos
> nome e turma são liberados. Um campo novo adicionado ao cadastro de aluno no futuro deve
> nascer invisível para o professor, sem exigir alteração nesta regra.

---

# Grupo 2 — Alunos

## US-04 — Cadastrar e manter alunos

**Persona**: Dono (afeta o Responsável) · **Criticidade**: 🔴 Crítica
**Atende**: RF-08, RF-09, RF-10, RF-13

> Como **dono**, quero **cadastrar os alunos com os dados necessários**, para **ter a base de
> quem estuda na escola**.

### Critérios de aceite

```gherkin
Cenário: Aluno menor de 18 anos exige responsável
  Dado que cadastro um aluno cuja data de nascimento indica menos de 18 anos
  Quando tento salvar sem informar nome, contato e CPF do responsável
  Então o cadastro é recusado
  E recebo a indicação de quais dados do responsável faltam

Cenário: Aluno maior de 18 anos não exige responsável
  Dado que cadastro um aluno cuja data de nascimento indica 18 anos ou mais
  Quando salvo sem dados de responsável
  Então o cadastro é aceito
  E os campos de responsável não são solicitados

Cenário: CPF em formato inválido
  Dado que informo um CPF com formato inválido
  Quando tento salvar
  Então o cadastro é recusado com mensagem específica sobre o CPF
```

- [ ] O dono consegue cadastrar aluno com nome, data de nascimento e contato
- [ ] O dono consegue editar os dados de um aluno
- [ ] O dono consegue buscar alunos pelo nome
- [ ] A lista de alunos é legível e operável no celular

---

## US-05 — Inativar aluno preservando o histórico

**Persona**: Dono · **Criticidade**: ⚪ Não crítica
**Atende**: RF-11, RF-12

> Como **dono**, quero **inativar um aluno que saiu**, para **tirá-lo das listas sem perder o
> histórico financeiro dele**.

### Critérios de aceite

```gherkin
Cenário: Aluno inativado sai das listas operacionais
  Dado que inativo um aluno
  Quando consulto listas de alunos ativos ou listas de aula
  Então ele não aparece

Cenário: Histórico financeiro é preservado
  Dado que inativei um aluno que possuía pagamentos registrados
  Quando consulto relatórios de meses anteriores
  Então os pagamentos dele continuam contabilizados exatamente como antes

Cenário: Exclusão definitiva é impedida
  Dado que um aluno possui histórico financeiro
  Quando tento excluí-lo definitivamente
  Então a operação é recusada
  E sou orientado a inativá-lo
```

---

## US-06 — Consultar o histórico de um aluno

**Persona**: Dono · **Criticidade**: ⚪ Não crítica
**Atende**: RF-14

> Como **dono**, quero **ver o histórico de pagamentos de um aluno específico**, para
> **responder rapidamente quando uma família questiona uma cobrança**.

### Critérios de aceite

- [ ] O dono consegue abrir a ficha de um aluno e ver seus pagamentos registrados
- [ ] O histórico mostra data, valor, forma de pagamento e mês de referência
- [ ] O histórico inclui as matrículas encerradas do aluno
- [ ] O histórico indica a qual turma cada pagamento se refere
- [ ] O professor não tem acesso a esta tela

---

# Grupo 3 — Turmas

## US-07 — Cadastrar e manter turmas

**Persona**: Dono · **Criticidade**: 🔴 Crítica
**Atende**: RF-15, RF-16, RF-18, RF-19

> Como **dono**, quero **cadastrar as turmas com seus dias de funcionamento e o professor
> responsável**, para **estruturar a operação da escola**.

### Critérios de aceite

```gherkin
Cenário: Turma define livremente seus dias
  Dado que cadastro uma turma
  Quando seleciono os dias da semana em que ela funciona
  Então posso escolher de um a sete dias
  E a turma passa a oferecer exatamente esses dias para matrícula
```

- [ ] O dono consegue cadastrar turma com nome, nível, horário e professor responsável
- [ ] Cada turma tem exatamente um professor responsável
- [ ] O dono consegue editar os dados de uma turma
- [ ] O dono consegue inativar uma turma, preservando o histórico
- [ ] Uma turma inativa não aceita novas matrículas

---

## US-08 — Definir a tabela de preços da turma

**Persona**: Dono · **Criticidade**: 🔴 Crítica
**Atende**: RF-17

> Como **dono**, quero **definir quanto custa treinar 1, 2 ou mais vezes por semana em cada
> turma**, para **que o valor da mensalidade seja calculado corretamente na matrícula**.

### Critérios de aceite

```gherkin
Cenário: Preço por quantidade de dias contratados
  Dado que uma turma funciona em três dias da semana
  Quando defino sua tabela de preços
  Então informo um valor para 1 dia, um para 2 dias e um para 3 dias

Cenário: Preço não precisa ser proporcional
  Dado que o valor para 1 dia é R$ 150,00
  Quando defino o valor para 2 dias como R$ 250,00
  Então o sistema aceita
  E não impõe que o valor de 2 dias seja o dobro do de 1 dia

Cenário: Cada turma tem sua própria tabela
  Dado que existem duas turmas distintas
  Quando defino as tabelas de preço
  Então cada uma mantém valores independentes da outra

Cenário: Valores monetários sem erro de arredondamento
  Dado qualquer valor informado na tabela
  Quando ele é armazenado e recuperado
  Então o valor retorna exatamente igual ao informado, sem centavo perdido ou acrescentado
```

---

# Grupo 4 — Matrícula

## US-09 — Matricular aluno escolhendo os dias

**Persona**: Dono (afeta o Responsável) · **Criticidade**: 🔴 Crítica
**Atende**: RF-20, RF-21, RF-22, RF-25 · **Invariantes**: INV-01, INV-03

> Como **dono**, quero **matricular um aluno numa turma escolhendo em quais dias ele treina**,
> para **que a cobrança e a lista de chamada reflitam a realidade**.

### Critérios de aceite

```gherkin
Cenário: Escolha de subconjunto dos dias da turma
  Dado que a turma Intermediária funciona na terça e na quinta
  Quando matriculo o Joãozinho escolhendo apenas a terça
  Então a matrícula dele registra somente a terça
  E ele não é considerado aluno da aula de quinta

Cenário: Valor sugerido conforme a quantidade de dias
  Dado que a turma tem tabela de R$ 150,00 para 1 dia e R$ 250,00 para 2 dias
  Quando matriculo um aluno escolhendo dois dias
  Então o sistema sugere R$ 250,00 como valor mensal da matrícula

Cenário: Aluno em mais de uma turma
  Dado que um aluno já possui matrícula ativa numa turma
  Quando o matriculo também em outra turma
  Então as duas matrículas coexistem
  E cada uma tem seu próprio valor e seu próprio dia de vencimento

Cenário: Dia de vencimento pertence à matrícula
  Dado que crio uma matrícula
  Quando defino o dia de vencimento mensal
  Então esse dia fica gravado na matrícula
  E não afeta outras matrículas do mesmo aluno

Cenário: Não é possível escolher dia fora da turma
  Dado que a turma funciona apenas na terça e na quinta
  Quando tento matricular um aluno na segunda-feira
  Então a operação é recusada
```

---

## US-10 — Ajustar o valor da matrícula

**Persona**: Dono (afeta o Responsável) · **Criticidade**: 🔴 Crítica
**Atende**: RF-23, RF-24 · **Invariante**: INV-02

> Como **dono**, quero **poder alterar o valor mensal de uma matrícula específica**, para
> **conceder desconto ou bolsa sem mudar o preço da turma inteira**.

### Critérios de aceite

```gherkin
Cenário: Desconto gravado na matrícula
  Dado que a tabela da turma indica R$ 200,00 para dois dias
  Quando matriculo um aluno e ajusto o valor para R$ 150,00
  Então a matrícula dele passa a valer R$ 150,00
  E o preço da turma permanece R$ 200,00 para os demais alunos

Cenário: Bolsa integral
  Dado que concedo bolsa integral a um aluno
  Quando defino o valor da matrícula dele como zero
  Então ele é tratado como isento
  E não aparece na lista de vencimentos

Cenário: Isentos são visíveis na gestão
  Dado que existem alunos com matrícula de valor zero
  Quando consulto os relatórios
  Então consigo ver quantos alunos isentos a escola mantém

Cenário: Alunos da mesma turma com valores diferentes
  Dado que dois alunos estão na mesma turma com os mesmos dias
  Quando um deles tem desconto
  Então cada matrícula mantém seu próprio valor
  E o relatório da turma soma os valores efetivamente recebidos, não o preço de tabela
```

---

## US-11 — Registrar a taxa de matrícula

**Persona**: Dono · **Criticidade**: ⚪ Não crítica
**Atende**: RF-26

> Como **dono**, quero **registrar a taxa que o aluno paga ao entrar na escola**, para **que
> essa receita apareça no resultado**.

### Critérios de aceite

```gherkin
Cenário: Taxa distinta da mensalidade
  Dado que registro a taxa de matrícula de um aluno novo
  Quando consulto os relatórios do período
  Então a taxa é contabilizada como receita
  E aparece separada das mensalidades

Cenário: Taxa cobrada uma única vez
  Dado que um aluno já teve sua taxa de matrícula registrada
  Quando consulto a matrícula dele
  Então fica claro que a taxa já foi paga
```

---

## US-12 — Encerrar uma matrícula

**Persona**: Dono · **Criticidade**: ⚪ Não crítica
**Atende**: RF-27

> Como **dono**, quero **encerrar a matrícula de um aluno que saiu de uma turma**, para **que
> ele pare de gerar cobrança sem que eu perca o histórico**.

### Critérios de aceite

- [ ] O dono consegue encerrar uma matrícula específica
- [ ] A matrícula encerrada deixa de gerar vencimentos
- [ ] O aluno some das listas de aula daquela turma
- [ ] Os pagamentos já registrados naquela matrícula permanecem nos relatórios
- [ ] Encerrar uma matrícula não afeta as outras matrículas do mesmo aluno
- [ ] Um aluno sem nenhuma matrícula ativa continua existindo no cadastro

---

# Grupo 5 — Aula do dia

## US-13 — Consultar a lista da aula do dia

**Persona**: Professor · **Criticidade**: 🔴 Crítica
**Atende**: RF-28, RF-29, RF-30 · **Invariantes**: INV-01, INV-05, INV-06

> Como **professor**, quero **abrir a lista dos alunos da minha turma no dia de hoje**, para
> **conferir quem realmente é daquela aula**.

### Critérios de aceite

```gherkin
Cenário: Lista filtrada pelo dia da semana
  Dado que a turma Intermediária funciona na terça e na quinta
  E que o Joãozinho está matriculado apenas na terça
  E que a Maria está matriculada na terça e na quinta
  Quando abro a lista da Intermediária de uma quinta-feira
  Então vejo a Maria
  E não vejo o Joãozinho

Cenário: Dia de hoje no fuso da escola
  Dado que acesso o sistema
  Quando o sistema determina que dia da semana é hoje
  Então usa o fuso horário de São Paulo
  E não o fuso do dispositivo ou do servidor

Cenário: Alunos inativos não aparecem
  Dado que um aluno da turma foi inativado ou teve a matrícula encerrada
  Quando abro a lista da aula
  Então ele não aparece

Cenário: A lista mostra apenas nome
  Dado que estou autenticado como professor
  Quando abro a lista da aula
  Então vejo apenas os nomes dos alunos
  E nenhum outro dado pessoal

Cenário: Acesso rápido
  Dado que entro no sistema como professor
  Quando quero ver a lista da minha turma de hoje
  Então chego nela em no máximo três toques
```

---

# Grupo 6 — Receitas

## US-14 — Lançar pagamento pelo celular

**Persona**: Dono (afeta o Responsável) · **Criticidade**: 🔴 Crítica
**Atende**: RF-31, RF-32, RF-33, RF-34, RF-35 · **Invariante**: INV-04

> Como **dono**, quero **registrar o pagamento na hora em que recebo, pelo celular**, para
> **não depender de lembrar disso depois**.

### Critérios de aceite

```gherkin
Cenário: Lançamento rápido
  Dado que estou na tela inicial do sistema no celular
  Quando registro um pagamento
  Então concluo a operação em no máximo três toques a partir da tela inicial

Cenário: Dados registrados no pagamento
  Dado que registro um pagamento
  Quando confirmo a operação
  Então ficam gravados a matrícula, o valor, a data, a forma de pagamento e o mês de referência

Cenário: Valor corresponde ao da matrícula
  Dado que a matrícula do aluno vale R$ 150,00
  Quando registro o pagamento dela
  Então o valor sugerido é R$ 150,00

Cenário: Situação do mês de referência
  Dado que registrei o pagamento de um aluno referente a um determinado mês
  Quando consulto aquela matrícula
  Então aquele mês aparece como pago

Cenário: Soma de valores sem erro de arredondamento
  Dado um conjunto qualquer de pagamentos registrados
  Quando o sistema soma seus valores
  Então o total corresponde exatamente à soma dos valores individuais, sem desvio de centavos

Cenário: Aluno com duas matrículas
  Dado que um aluno tem matrícula em duas turmas
  Quando registro um pagamento
  Então indico a qual das duas matrículas ele se refere
```

---

# Grupo 7 — Despesas

## US-15 — Registrar despesas

**Persona**: Dono · **Criticidade**: ⚪ Não crítica
**Atende**: RF-36, RF-37, RF-38

> Como **dono**, quero **registrar as despesas da escola**, para **saber se o mês fechou
> positivo**.

### Critérios de aceite

- [ ] O dono consegue lançar uma despesa com descrição, valor, data e categoria
- [ ] O sistema oferece uma lista inicial de categorias de despesa
- [ ] O dono consegue criar uma nova categoria quando precisar
- [ ] O dono consegue editar e excluir uma despesa lançada
- [ ] As despesas aparecem no cálculo de resultado do período
- [ ] O lançamento é operável no celular
- [ ] O professor não tem acesso a esta tela

---

# Grupo 8 — Cobrança

## US-16 — Avisar os vencimentos do dia

**Persona**: Dono, Responsável · **Criticidade**: 🔴 Crítica
**Atende**: RF-39, RF-40, RF-41 · **Invariante**: INV-05

> Como **dono**, quero **ver quem vence hoje e avisar com um toque**, para **cobrar sem depender
> da minha memória**.

### Critérios de aceite

```gherkin
Cenário: Vencimentos do dia na tela inicial
  Dado que existem matrículas cujo dia de vencimento é hoje
  Quando abro a tela inicial
  Então vejo a relação dessas matrículas

Cenário: Mensagem pronta para envio
  Dado que vejo uma matrícula vencendo hoje
  Quando aciono o botão de aviso
  Então o WhatsApp abre com a mensagem de cobrança já escrita
  E o destinatário é o contato do responsável, no caso de aluno menor de 18 anos

Cenário: Destinatário para aluno adulto
  Dado que o aluno tem 18 anos ou mais e não possui responsável cadastrado
  Quando aciono o aviso
  Então o destinatário é o contato do próprio aluno

Cenário: Isentos não são cobrados
  Dado que existe uma matrícula com valor zero
  Quando consulto os vencimentos do dia
  Então essa matrícula não aparece

Cenário: Dia corrente no fuso da escola
  Dado que o sistema determina quais matrículas vencem hoje
  Quando faz esse cálculo
  Então usa o fuso horário de São Paulo
```

---

# Grupo 9 — Relatórios

## US-17 — Acompanhar receita por turma e resultado

**Persona**: Dono · **Criticidade**: 🔴 Crítica
**Atende**: RF-42, RF-43, RF-44, RF-45, RF-47 · **Invariantes**: INV-04, INV-07

> Como **dono**, quero **ver quanto cada turma gerou e se o mês fechou positivo**, para
> **entender o negócio pela primeira vez**.

### Critérios de aceite

```gherkin
Cenário: Receita por turma
  Dado que existem pagamentos registrados em várias turmas no período
  Quando consulto o relatório por turma
  Então vejo o total recebido em cada turma

Cenário: Valores refletem o que foi recebido
  Dado que uma turma tem alunos com desconto e alunos isentos
  Quando consulto a receita dessa turma
  Então o total corresponde aos valores efetivamente pagos
  E não ao preço de tabela multiplicado pela quantidade de alunos

Cenário: Resultado do período
  Dado que existem receitas e despesas registradas no período
  Quando consulto o resultado
  Então vejo a receita total, a despesa total e a diferença entre elas

Cenário: Três recortes de período
  Dado que consulto os relatórios
  Quando escolho o período
  Então posso selecionar um mês fechado, um intervalo de datas personalizado, ou comparar meses

Cenário: Alunos isentos visíveis
  Dado que a escola mantém alunos com bolsa integral
  Quando consulto o relatório
  Então vejo quantos alunos isentos existem

Cenário: Somatórias sem erro de arredondamento
  Dado qualquer conjunto de lançamentos no período
  Quando o sistema calcula os totais
  Então o resultado corresponde exatamente à soma dos valores individuais

Cenário: Relatórios partem da data de corte
  Dado que o sistema começou a ser usado numa determinada data
  Quando consulto qualquer relatório
  Então ele considera apenas os lançamentos feitos no sistema
  E não há tentativa de reconstruir períodos anteriores
```

---

## US-18 — Acompanhar a inadimplência

**Persona**: Dono (afeta o Responsável) · **Criticidade**: 🔴 Crítica
**Atende**: RF-46

> Como **dono**, quero **saber quem está devendo e de qual mês**, para **cobrar antes que
> acumule**.

### Critérios de aceite

```gherkin
Cenário: Matrícula sem pagamento no mês de referência
  Dado que uma matrícula ativa não tem pagamento registrado para determinado mês
  E que a data de vencimento daquele mês já passou
  Quando consulto a situação de inadimplência
  Então essa matrícula aparece como pendente, com o mês indicado

Cenário: Matrícula em dia
  Dado que uma matrícula tem pagamento registrado para o mês de referência
  Quando consulto a inadimplência
  Então ela não aparece como pendente

Cenário: Isentos não são inadimplentes
  Dado que existe uma matrícula com valor zero
  Quando consulto a inadimplência
  Então ela não aparece como pendente

Cenário: Matrícula encerrada não gera pendência futura
  Dado que encerrei uma matrícula
  Quando consulto meses posteriores ao encerramento
  Então ela não aparece como pendente
```

---

# Grupo 10 — Tela inicial

## US-19 — Ver a tela inicial do meu perfil

**Persona**: Dono, Professor · **Criticidade**: ⚪ Não crítica
**Atende**: RF-48

> Como **usuário**, quero **que a tela inicial mostre o que importa para o meu papel**, para
> **não perder tempo procurando**.

### Critérios de aceite

- [ ] O dono vê, ao entrar, os vencimentos do dia e o atalho de lançar pagamento
- [ ] O professor vê, ao entrar, suas turmas com aula no dia de hoje
- [ ] O professor não vê nenhuma informação financeira na tela inicial
- [ ] A tela inicial é totalmente operável no celular
- [ ] Quando não há vencimentos no dia, o dono vê uma indicação clara disso

---

# Grupo 11 — Auditoria

## US-20 — Rastrear quem fez cada lançamento

**Persona**: Dono (afeta o Responsável) · **Criticidade**: ⚪ Não crítica
**Atende**: RF-49, RF-50, RF-51

> Como **dono**, quero **saber quem registrou cada lançamento e quando**, para **ter
> rastreabilidade do que acontece no sistema**.

### Critérios de aceite

- [ ] Todo lançamento financeiro grava o autor e a data/hora de criação
- [ ] Toda criação ou alteração de matrícula grava o autor e a data/hora
- [ ] Entradas no sistema, falhas de autenticação e acessos negados são registrados
- [ ] O registro de auditoria não pode ser alterado nem apagado pela aplicação
- [ ] Nenhum dado sensível (CPF, senha) aparece nos registros

---

# Grupo 12 — Unidades *(acrescentado em 31/07/2026)*

## US-21 — Gerenciar unidades

**Persona**: Dono · **Criticidade**: 🔴 Crítica
**Atende**: RF-52 a RF-58 · **Invariante**: INV-08

> Como **dono**, quero **cadastrar as unidades da escola e definir em quais cada pessoa
> trabalha**, para **manter os dados de cada filial separados**.

### Critérios de aceite

```gherkin
Cenário: Operação com uma única unidade não exige escolha
  Dado que a escola possui apenas uma unidade
  Quando eu opero o sistema
  Então nenhuma etapa de seleção de unidade me é apresentada
  E o comportamento é idêntico ao de um sistema sem múltiplas unidades

Cenário: Dado pertence a exatamente uma unidade
  Dado que cadastro um aluno, uma turma ou um lançamento
  Quando o registro é criado
  Então ele fica vinculado a uma unidade
  E nunca a nenhuma, nem a mais de uma

Cenário: Consulta escopada pela unidade do usuário
  Dado que estou vinculado apenas à unidade A
  Quando consulto alunos, turmas, matrículas ou lançamentos
  Então vejo somente registros da unidade A
  E o escopo é aplicado no servidor, não na interface

Cenário: Professor restrito à sua unidade
  Dado que sou professor vinculado à unidade A
  Quando tento acessar uma turma da unidade B, inclusive informando o identificador diretamente
  Então o acesso é negado

Cenário: Alternância entre unidades
  Dado que tenho acesso a mais de uma unidade
  Quando alterno a unidade ativa
  Então todas as telas passam a refletir a unidade escolhida

Cenário: Relatórios por unidade e consolidado
  Dado que existem lançamentos em mais de uma unidade
  Quando consulto os relatórios
  Então vejo os valores de cada unidade e o total consolidado
```

> **RF-58, primeiro cenário**, é o mais importante desta história. A escola tem **uma** unidade
> hoje. Se o recurso introduzir uma etapa de seleção na operação diária, ele piora o produto
> real em nome de um cenário hipotético.

---

# Verificação de cobertura

## Requisitos funcionais

| História | Requisitos atendidos |
| -------- | -------------------- |
| US-01 | RF-01, RF-06, RF-07 |
| US-02 | RF-02, RF-03 |
| US-03 | RF-04, RF-05 |
| US-04 | RF-08, RF-09, RF-10, RF-13 |
| US-05 | RF-11, RF-12 |
| US-06 | RF-14 |
| US-07 | RF-15, RF-16, RF-18, RF-19 |
| US-08 | RF-17 |
| US-09 | RF-20, RF-21, RF-22, RF-25 |
| US-10 | RF-23, RF-24 |
| US-11 | RF-26 |
| US-12 | RF-27 |
| US-13 | RF-28, RF-29, RF-30 |
| US-14 | RF-31, RF-32, RF-33, RF-34, RF-35 |
| US-15 | RF-36, RF-37, RF-38 |
| US-16 | RF-39, RF-40, RF-41 |
| US-17 | RF-42, RF-43, RF-44, RF-45, RF-47 |
| US-18 | RF-46 |
| US-19 | RF-48 |
| US-20 | RF-49, RF-50, RF-51 |
| US-21 | RF-52, RF-53, RF-54, RF-55, RF-56, RF-57, RF-58 |

✅ **RF-01 a RF-58 — cobertura completa, sem requisito órfão e sem duplicidade.**

> **Nota de revisão (31/07/2026)**: o escopo por unidade (INV-08) acrescenta critério de aceite
> às histórias US-04, US-07, US-09, US-13, US-14, US-15, US-17 e US-18 — todas passam a operar
> dentro da unidade ativa. O detalhamento desses critérios ocorre no Functional Design da
> unidade que constrói cada uma.

## Invariantes de domínio

| Invariante | Coberto em |
| ---------- | ---------- |
| INV-01 Matrícula é aluno × turma × dias | US-09, US-13 |
| INV-02 Valor pertence à matrícula | US-10 |
| INV-03 Vencimento pertence à matrícula | US-09 |
| INV-04 Dinheiro em centavos inteiros | US-08, US-14, US-17 |
| INV-05 Fuso America/Sao_Paulo | US-13, US-16 |
| INV-06 Allow list do professor | US-03, US-13 |
| INV-07 Data de corte | US-17 |
| INV-08 Escopo por unidade | US-21 |

✅ **Os 7 invariantes aparecem como critério de aceite verificável, não como texto descritivo.**

## Histórias críticas

🔴 US-01, US-03, US-04, US-07, US-08, US-09, US-10, US-13, US-14, US-16, US-17, US-18

Estas concentram o esforço de teste end-to-end (RNF-23) e são as que precisam estar impecáveis
na homologação com o cliente.

---

# Validação INVEST

| Critério | Avaliação |
| -------- | --------- |
| **Independent** | Atendido, com dependências legítimas de sequência: US-07 e US-08 precedem US-09; US-09 precede US-13, US-14, US-16 e US-18. Não há dependência circular |
| **Negotiable** | Atendido — as histórias descrevem intenção e regra de negócio, não solução técnica. Nenhuma menciona tabela, endpoint ou componente |
| **Valuable** | Atendido — cada história entrega valor perceptível a uma persona identificada |
| **Estimable** | Atendido — escopo delimitado pelos requisitos referenciados em cada história |
| **Small** | Atendido — nenhuma história abrange mais de 5 requisitos funcionais |
| **Testable** | Atendido — todo critério de aceite é objetivamente verificável, seja por cenário Gherkin ou por item de verificação |

# Propriedades testáveis (PBT, modo Parcial)

Antecipação para a fase de Functional Design (PBT-01 é avaliada lá; aqui apenas se registra o
que já é visível).

| História | Propriedade | Categoria |
| -------- | ----------- | --------- |
| US-08, US-14, US-17 | A soma de valores monetários é exata, comutativa e associativa para qualquer conjunto de lançamentos | Invariante |
| US-09, US-13 | Um aluno aparece na lista de um dia se e somente se sua matrícula ativa inclui aquele dia | Invariante |
| US-10 | O valor efetivo de uma matrícula nunca é negativo | Invariante |
| US-03 | Nenhuma resposta destinada ao professor contém campo fora da allow list, para qualquer aluno gerado | Invariante |
| US-17 | O resultado do período é sempre igual à receita total menos a despesa total | Invariante |

Histórias sem propriedade identificada: US-02, US-06, US-11, US-12, US-15, US-19, US-20 —
operações de cadastro sem transformação algorítmica.
