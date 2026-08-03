# Regras de Negócio — U2 Cadastros e Aula do Dia

**Estágio**: CONSTRUCTION — Functional Design (U2)
**Gerado em**: 2026-07-31T19:04:51Z

Numeração continua a da U1, que terminou em RN-55.

---

## 1. Aluno e responsável

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-56** | Aluno com menos de 18 anos na data do cadastro | Nome, contato e CPF do responsável são obrigatórios |
| **RN-57** | Aluno com 18 anos ou mais | Dados de responsável não são solicitados |
| **RN-58** | CPF informado | Armazenado apenas com dígitos, com dígito verificador validado |
| **RN-59** | CPF com dígito verificador inválido | Recusado, com mensagem específica |
| **RN-60** | Aluno completa 18 anos após o cadastro | Os dados do responsável **permanecem**. Não há remoção automática |
| **RN-61** | Aluno com histórico financeiro | Não pode ser excluído. Apenas inativado |
| **RN-62** | Aluno inativado | Suas matrículas ativas são encerradas na mesma operação |

> **RN-60 merece atenção.** O aluno que faz 18 anos não perde o responsável cadastrado — a
> relação financeira pode continuar. Remover automaticamente apagaria o dado de quem paga, sem
> ninguém pedir.

---

## 2. Turma

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-63** | Cadastro de turma | Exige nome, horário e ao menos um dia de funcionamento |
| **RN-64** | Dias da turma | De 1 a 7, sem repetição |
| **RN-65** | Professor da turma | **Opcional**. Pode ser definido depois |
| **RN-66** | Turma sem professor | Não aparece na lista da aula do dia de nenhum professor |
| **RN-67** | Turma inativada | Não aceita novas matrículas. As existentes permanecem até serem encerradas |
| **RN-68** | Remoção de um dia da turma | Recusada se houver matrícula ativa que use aquele dia |

> **RN-68 impede um estado impossível**: matrícula com dia que a turma não oferece mais.
> Sem ela, o aluno simplesmente sumiria da lista sem que ninguém entendesse por quê.

---

## 3. Tabela de preços

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-69** | Tabela de preços | Uma linha por quantidade de dias contratável |
| **RN-70** | Preço de N dias | **Não** precisa ser proporcional ao de 1 dia |
| **RN-71** | Quantidade sem preço definido | Não pode ser contratada. A matrícula é recusada |
| **RN-72** | Preço | Nunca negativo. Zero é permitido e significa isenção pela turma |

---

## 4. Matrícula

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-73** | Dias escolhidos na matrícula | Devem ser **subconjunto** dos dias da turma (INV-01) |
| **RN-74** | Dia escolhido fora dos dias da turma | Operação recusada |
| **RN-75** | Ao menos um dia | Obrigatório. Matrícula sem dia não existe |
| **RN-76** | Valor sugerido | Vem da tabela da turma, pela quantidade de dias escolhidos |
| **RN-77** | Valor sugerido | **Editável**, permitindo desconto, bolsa ou acordo específico (INV-02) |
| **RN-78** | Valor igual a zero | Matrícula isenta. Não gera vencimento |
| **RN-79** | Valor negativo | Recusado |
| **RN-80** | Dia de vencimento | Obrigatório, de 1 a 31, próprio da matrícula (INV-03) |
| **RN-81** | Data de início | Informada pelo dono. Pode ser retroativa ou futura |
| **RN-82** | Aluno com matrícula ativa na mesma turma | Segunda matrícula na mesma turma é recusada |
| **RN-83** | Aluno em duas turmas com dia e horário coincidentes | **Avisa e permite** — o dono decide |
| **RN-84** | Encerramento | Na data informada, que não pode ser anterior ao início |
| **RN-85** | Matrícula encerrada | Não gera vencimento a partir do mês seguinte ao encerramento |

> **RN-83, sobre avisar em vez de bloquear.** O dono sabe coisas que o sistema não sabe:
> treino extra, reposição, quadra diferente. Ser impedido por uma regra incontornável é o tipo
> de coisa que faz alguém abandonar o sistema.

---

## 5. Valor em vigor ⚠️

Resolução da contradição entre Q3 e Q4.

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-86** | Alteração de valor de matrícula | **Não** sobrescreve o valor corrente. Grava valor futuro com vigência no primeiro dia do mês seguinte |
| **RN-87** | Consulta do valor devido | Derivada por função pura, comparando a data de referência com a data de vigência |
| **RN-88** | Data de vigência já alcançada | O valor futuro passa a ser o valor em vigor |
| **RN-89** | Nova alteração antes da vigência anterior | Substitui o valor futuro pendente. Não empilha |
| **RN-90** | Data de vigência | Sempre o primeiro dia de um mês |
| **RN-91** | Interface | Informa explicitamente a partir de quando o novo valor vale |

### Por que não há rotina de promoção

O valor em vigor é **sempre derivado**, nunca promovido por tarefa agendada.

Uma rotina de virada de mês poderia falhar, atrasar ou executar duas vezes — e o valor cobrado
passaria a depender de infraestrutura em vez de regra. Derivando, o resultado é idêntico em
qualquer momento e verificável por propriedade.

### Exemplo

```text
Matricula: monthlyAmount R$ 150
15/03 -> dono altera para R$ 250
         nextAmount = R$ 250
         nextAmountEffectiveFrom = 01/04

Consulta em 20/03  -> R$ 150   (vigencia ainda nao alcancada)
Consulta em 01/04  -> R$ 250
Consulta em 10/05  -> R$ 250
```

---

## 6. Lista da aula do dia ⚠️

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-92** | Lista de uma turma num dia | Contém os alunos cuja matrícula **ativa** inclui aquele dia (INV-01) |
| **RN-93** | Aluno inativo ou matrícula encerrada | Não aparece |
| **RN-94** | Determinação do dia corrente | No fuso da escola (INV-05) |
| **RN-95** | Professor consultando | Alcança apenas turmas sob sua responsabilidade |
| **RN-96** | Registro devolvido ao professor | Contém exclusivamente identificador e nome (INV-06) |
| **RN-97** | Turma de outro professor | Acesso negado, inclusive por identificador direto. Evento registrado |
| **RN-98** | Turma sem professor | Não aparece para ninguém |
| **RN-99** | Matrícula com início futuro | Não aparece antes da data de início |

> **RN-92 é a formulação da regra central do sistema.** O cenário do Joãozinho — matriculado só
> na terça, ausente da lista de quinta — é o critério de aceite da US-13 e a razão de o
> `EnrollmentDay` existir.

---

## 7. Escopo por filial

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-100** | Todo registro criado nesta unidade | Recebe a filial ativa (INV-08) |
| **RN-101** | Toda consulta desta unidade | Escopada pelas filiais do usuário, no servidor |
| **RN-102** | Matrícula | Aluno e turma devem pertencer **à mesma filial** |
| **RN-103** | Tentativa de matricular aluno de outra filial | Recusada. Evento registrado |

---

## 8. Cenários de erro

| Cenário | Comportamento |
| ------- | ------------- |
| CPF inválido | Mensagem específica no campo |
| Menor sem responsável | Mensagem indicando quais dados faltam |
| Dia fora dos dias da turma | Recusa com indicação dos dias disponíveis |
| Quantidade de dias sem preço | Recusa orientando a definir o preço na turma |
| Aluno já matriculado na turma | Recusa com indicação da matrícula existente |
| Conflito de horário | **Aviso**, com confirmação para prosseguir |
| Aluno de outra filial | Acesso negado, registrado |
| Remoção de dia com matrícula ativa | Recusa indicando quantas matrículas usam o dia |
| Falha inesperada | Mensagem genérica; detalhe apenas no registro interno |

---

## 9. Casos de borda

| Caso | Tratamento |
| ---- | ---------- |
| Aluno faz 18 anos entre cadastro e edição | Responsável permanece; não é solicitado novamente |
| Vencimento no dia 31 | Resolvido para o último dia do mês (RN-45, U1) |
| Matrícula iniciando e encerrando no mesmo mês | Permitida; gera no máximo um vencimento |
| Turma com um único dia | Normal. Tabela de preços com uma linha |
| Turma com sete dias | Normal. Tabela com sete linhas |
| Aluno com valor zero em todas as matrículas | Isento; não aparece em vencimento algum |
| Dois alunos com o mesmo nome | Permitido. A busca exibe data de nascimento para distinguir |
| Mesmo CPF de responsável em vários alunos | Permitido — são irmãos (Q2=A) |
| Turma inativada com matrículas ativas | Matrículas permanecem; a turma não aceita novas |

---

## 10. Rastreabilidade

| História | Regras |
| -------- | ------ |
| US-04 Cadastrar alunos | RN-56 a RN-61 |
| US-05 Inativar aluno | RN-61, RN-62 |
| US-07 Cadastrar turmas | RN-63 a RN-68 |
| US-08 Tabela de preços | RN-69 a RN-72 |
| US-09 Matricular com dias | RN-73 a RN-85, RN-102 |
| US-10 Ajustar valor | RN-77 a RN-79, RN-86 a RN-91 |
| US-12 Encerrar matrícula | RN-84, RN-85 |
| US-13 Lista da aula do dia | RN-92 a RN-99 |

| Invariante | Regras |
| ---------- | ------ |
| INV-01 | RN-73, RN-74, RN-75, RN-92 |
| INV-02 | RN-77, RN-86 a RN-91 |
| INV-03 | RN-80 |
| INV-05 | RN-94 |
| INV-06 | RN-96, RN-97 |
| INV-08 | RN-100 a RN-103 |
