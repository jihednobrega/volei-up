# Personas — Sistema de Gestão da Escola de Vôlei UP

**Estágio**: INCEPTION — User Stories, Parte 2
**Gerado em**: 2026-07-31T19:04:51Z
**Base**: `requirements.md` (seção 3 — Atores), `docs/vision.md`

> As personas abaixo são **arquétipos**, construídos a partir do que o cliente relatou. Não
> representam pessoas específicas nem seus dados reais.

---

## P-01 — O Dono

**Papel no sistema**: `DONO` — acesso total
**Tipo**: usuário primário

### Contexto

É o dono da escola e, muitas vezes, também dá aula. Administra o negócio nos intervalos: entre
uma turma e outra, no carro, na beira da quadra. Não tem escritório fixo nem horário
administrativo definido.

Hoje controla tudo em planilhas de Excel — uma por turma, refeita todo mês, com nome do aluno,
data do pagamento e valor. O método funcionou enquanto a escola era pequena.

### Objetivos

- Saber, com segurança, quem pagou e quem não pagou
- Saber quanto cada turma gera e se o mês fechou positivo
- Registrar o pagamento no momento em que recebe, onde quer que esteja
- Parar de depender da memória para cobrar

### Frustrações atuais

- *"Desde abril que não consigo fazer a planilha fielzinha"* — perdeu a confiança no próprio controle
- Refazer a planilha todo mês é trabalho repetido que não gera informação nova
- Recebe pagamento na quadra e esquece de lançar depois
- Não tem ideia de quanto cada turma realmente gera
- Descobre inadimplência tarde, quando já acumulou

### Perfil técnico

**Baixo.** Usa WhatsApp e Excel no nível básico. Não tem paciência para sistema complicado e
não vai ler manual. Se a tela pedir explicação, ele volta para a planilha.

### Contexto de uso

| Aspecto | Realidade |
| ------- | --------- |
| Dispositivo | **Celular**, quase sempre. Computador é exceção |
| Local | Quadra, carro, rua — raramente sentado |
| Duração | Sessões curtas, de segundos a poucos minutos |
| Interrupção | Alta — pode ser interrompido no meio de qualquer tarefa |
| Conexão | Rede móvel, nem sempre boa |

### Critério de sucesso

> *"Recebi o pagamento do aluno na saída do treino, lancei ali mesmo no celular em menos de
> meio minuto, e no fim do mês o número que o sistema me mostra é confiável."*

### Implicações de design

- O lançamento de pagamento é o caminho mais curto do produto (RNF-02: no máximo 3 toques)
- Vocabulário do vôlei, não de sistema: "aluno", "turma", "mensalidade" — nunca "entidade", "registro" ou "transação"
- Nenhuma tarefa pode exigir mais de um punhado de campos
- Erro precisa dizer o que fazer, não o que aconteceu
- Alvos de toque generosos: ele opera em pé, com uma mão, às vezes no sol

---

## P-02 — O Professor

**Papel no sistema**: `PROFESSOR` — somente leitura, escopo restrito
**Tipo**: usuário secundário

### Contexto

Dá aula para uma ou mais turmas da escola. Chega na quadra alguns minutos antes do treino e
precisa saber quem são os alunos daquele dia. Não participa da gestão do negócio e não tem
qualquer envolvimento com dinheiro.

O problema concreto que ele vive: um aluno da turma Intermediária pode treinar só na terça, só
na quinta, ou nos dois dias. Sem lista confiável, ele aceita quem aparece.

### Objetivos

- Abrir a lista da turma do dia, rápido, antes do treino começar
- Conferir se quem chegou é realmente daquela aula

### Frustrações atuais

- Não tem lista nenhuma, ou tem uma lista desatualizada da turma inteira
- Não sabe distinguir quem treina naquele dia de quem treina no outro
- Fica constrangido em questionar um aluno sem ter como conferir

### Perfil técnico

**Médio-baixo.** Usa o celular com naturalidade, mas não vai explorar o sistema — quer abrir,
ver e fechar.

### Contexto de uso

| Aspecto | Realidade |
| ------- | --------- |
| Dispositivo | **Celular**, sempre |
| Local | Quadra, minutos antes da aula |
| Duração | Segundos. Abre, confere, guarda o telefone |
| Frequência | Uma vez por aula |

### Restrições de acesso e o motivo delas

O professor enxerga **apenas o nome do aluno e a turma**. Nada de valores, telefones, CPF,
data de nascimento ou dados do responsável.

Isso não é excesso de zelo técnico — é exigência literal do cliente, que a formulou assim:

> *"Os profs não podem ter acesso aos valores nem telefones dos alunos. Só o nome e a turma que
> o aluno está. Até por causa da LGPD e tal né. Meus professores são boas pessoas, mas não dá
> pra arriscar, depois vaza e eu me lasco."*

A restrição é uma **allow list**: o padrão é negar, e apenas dois campos são liberados. Aplicada
no servidor, na projeção da consulta (INV-06) — não escondida na interface.

Além disso, cada professor vê apenas as turmas sob sua responsabilidade.

### Critério de sucesso

> *"Chego na quadra, abro o celular e em três toques sei exatamente quem é da minha aula de
> hoje."*

---

## P-03 — O Responsável / Aluno

**Papel no sistema**: **não é usuário** — não possui acesso
**Tipo**: persona afetada

### Contexto

É o pai, mãe ou responsável de um aluno menor de idade — ou o próprio aluno, quando maior de
18. Nunca entra no sistema, mas está presente nele de duas formas: seus dados pessoais são
armazenados, e ele recebe a cobrança.

O acesso das famílias ao sistema foi deliberadamente adiado pelo cliente para uma fase
posterior.

### Como aparece no sistema

| Situação | Comportamento |
| -------- | ------------- |
| Aluno menor de 18 | Nome, contato e **CPF** do responsável são obrigatórios no cadastro (RF-09) |
| Aluno maior de 18 | Dados de responsável não são solicitados (RF-10) |
| Cobrança | Recebe mensagem de WhatsApp, enviada pelo dono a partir de um link pronto (RF-40) |

### Objetivos

- Saber quando a mensalidade vence, sem ter que perguntar
- Ter a certeza de que seus dados e os do filho estão protegidos

### Por que esta persona está documentada

Ela não usa o sistema, mas é **a razão de existirem as restrições de privacidade**. Manter o
responsável visível ao longo do projeto impede que a allow list do professor e as regras de
LGPD sejam tratadas como burocracia técnica descolada de gente real.

O dado mais sensível do sistema — CPF de um adulto, vinculado ao nome de uma criança — pertence
a esta persona, que não tem qualquer controle sobre ele.

### Critério de sucesso

> *"Recebo o aviso no dia certo, e nunca fico sabendo que meus dados vazaram."*

---

## Mapa de personas × histórias

| História | Dono | Professor | Responsável |
| -------- | :--: | :-------: | :---------: |
| US-01 Entrar no sistema | ● | ● | — |
| US-02 Gerenciar usuários professores | ● | — | — |
| US-03 Restringir o acesso do professor | ○ | ● | ◐ |
| US-04 Cadastrar e manter alunos | ● | — | ◐ |
| US-05 Inativar aluno preservando histórico | ● | — | — |
| US-06 Consultar histórico do aluno | ● | — | — |
| US-07 Cadastrar e manter turmas | ● | ○ | — |
| US-08 Definir a tabela de preços da turma | ● | — | — |
| US-09 Matricular aluno escolhendo os dias | ● | ○ | ◐ |
| US-10 Ajustar o valor da matrícula | ● | — | ◐ |
| US-11 Registrar a taxa de matrícula | ● | — | — |
| US-12 Encerrar matrícula | ● | — | — |
| US-13 Consultar a lista da aula do dia | ○ | ● | — |
| US-14 Lançar pagamento pelo celular | ● | — | ◐ |
| US-15 Registrar despesas | ● | — | — |
| US-16 Avisar os vencimentos do dia | ● | — | ● |
| US-17 Acompanhar receita e resultado | ● | — | — |
| US-18 Acompanhar inadimplência | ● | — | ◐ |
| US-19 Ver a tela inicial do meu perfil | ● | ● | — |
| US-20 Rastrear quem fez cada lançamento | ● | — | ◐ |

**Legenda**: ● ator principal · ○ ator secundário · ◐ afetado, sem acesso
