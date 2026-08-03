# Modelo de Lógica de Negócio — U2 Cadastros e Aula do Dia

**Estágio**: CONSTRUCTION — Functional Design (U2)
**Gerado em**: 2026-07-31T19:04:51Z

Independente de tecnologia. Descreve **o que** acontece e **por quê**.

---

## 1. Cadastro de aluno

```text
ENTRADA: nome, nascimento, contato, dados do responsavel (condicionais)

1. requireOwner()  ->  produz escopo de filial
2. Validar formato
3. ehMenorDeIdade(nascimento, hoje)?
   |
   +-- sim -> exigir nome, contato e CPF do responsavel   (RN-56)
   |          validar digito verificador do CPF           (RN-58, RN-59)
   |          armazenar apenas digitos
   |
   +-- nao -> nao solicitar dados de responsavel          (RN-57)
4. Gravar com a filial ativa                              (RN-100)
5. Auditar criacao
```

**A menoridade é calculada na data do cadastro**, não recalculada depois (RN-60). Um aluno que
completa 18 anos não perde o responsável cadastrado — a relação financeira pode continuar, e
remover automaticamente apagaria o dado de quem paga sem ninguém pedir.

---

## 2. Cadastro de turma e tabela de preços

```text
ENTRADA: nome, nivel, horario, dias, professor (opcional)

1. requireOwner()
2. Validar: ao menos um dia, sem repeticao               (RN-63, RN-64)
3. Gravar turma e seus dias, em transacao
4. Auditar

TABELA DE PRECOS (operacao separada)

1. Para cada quantidade de 1 ate a quantidade de dias da turma
     -> informar o valor mensal
2. Quantidade sem preco nao pode ser contratada          (RN-71)
3. Nenhuma proporcionalidade e imposta                   (RN-70)
```

A tabela é operação separada do cadastro porque o dono cadastra as turmas primeiro e define
preços depois — a ordem natural de quem migra de planilha.

---

## 3. Matrícula ⚠️

O fluxo mais importante desta unidade.

```text
ENTRADA: aluno, turma, dias escolhidos, valor, dia de vencimento, data de inicio

1. requireOwner()  ->  escopo de filial
2. Carregar turma, com seus dias e tabela de precos
3. Verificar que aluno e turma sao da MESMA filial       (RN-102)
   falha -> negar e registrar                            (RN-103)

4. VALIDAR OS DIAS                                       (INV-01)
   diasEscolhidos e subconjunto de diasDaTurma?
   nao -> recusar, indicando os dias disponiveis         (RN-74)
   vazio -> recusar                                      (RN-75)

5. VALOR
   sugerido = priceFor(tabela, quantidade de dias)       (RN-76)
   ausente  -> recusar, orientando a definir o preco     (RN-71)
   o dono pode ajustar o sugerido                        (RN-77)
   negativo -> recusar                                   (RN-79)

6. DUPLICIDADE
   ja existe matricula ativa deste aluno nesta turma?
   sim -> recusar                                        (RN-82)

7. CONFLITO DE HORARIO
   ha outra matricula ativa com dia e horario coincidentes?
   sim -> AVISAR e pedir confirmacao; NAO bloquear       (RN-83)

8. Gravar matricula e seus dias, em TRANSACAO
   matricula sem dias violaria o INV-01 e produziria
   aluno invisivel em toda lista de chamada

9. Auditar criacao, com valores anterior e novo          (Q7=C da U1)
```

**O passo 8 é crítico.** Gravar matrícula e dias em operações separadas deixaria uma janela em
que a matrícula existe sem dia algum. Nesse estado, o aluno não apareceria em lista nenhuma — e
ninguém saberia por quê.

---

## 4. Alteração de valor ⚠️

```text
ENTRADA: matricula, novo valor

1. requireOwner()
2. Validar valor nao negativo
3. NAO sobrescrever monthlyAmount                        (RN-86)
   nextAmount              = novo valor
   nextAmountEffectiveFrom = primeiro dia do mes seguinte
4. Nova alteracao antes da vigencia SUBSTITUI a pendente (RN-89)
5. Auditar, com valores anterior e novo
6. A interface informa a partir de quando vale           (RN-91)
```

### Derivação do valor em vigor

```text
amountInForce(matricula, dataReferencia):

    se nextAmountEffectiveFrom existe
       e nextAmountEffectiveFrom <= dataReferencia
    entao
        devolver nextAmount
    senao
        devolver monthlyAmount
```

Função **pura**. Sem tarefa agendada, sem promoção.

Uma rotina de virada de mês poderia falhar, atrasar ou executar duas vezes, e o valor cobrado
passaria a depender de infraestrutura em vez de regra. Derivando, o resultado é idêntico em
qualquer momento e verificável por propriedade.

---

## 5. Alteração de dias

```text
ENTRADA: matricula, novos dias

1. requireOwner()
2. Validar subconjunto dos dias da turma                 (RN-73)
3. Substituir os dias, em transacao
4. Recalcular o valor sugerido pela nova quantidade
5. Se o dono aceitar o novo valor
     -> aplicar a regra de vigencia da secao 4           (RN-86)
   Se mantiver o valor atual
     -> nada muda
6. Auditar
```

**A mudança de dias e a mudança de valor são decisões separadas.** Aumentar de 1 para 2 dias
sugere o novo preço, mas não o impõe — o dono pode ter combinado outra coisa com a família.

---

## 6. Encerramento

```text
ENTRADA: matricula, data de encerramento

1. requireOwner()
2. Validar que a data nao e anterior ao inicio           (RN-84)
3. Marcar encerrada, com a data informada
4. Auditar
```

A data é informada, não a corrente: o dono registra o que já aconteceu, nem sempre no dia em
que aconteceu (Q7=A).

---

## 7. Lista da aula do dia ⚠️

A consulta central do sistema.

```text
ENTRADA: professor, turma, dia da semana

1. requireTeacher()  ->  escopo de filial
2. Consulta UNICA, no modulo restrito lib/db/teacher/:

   alunos
     onde matricula.turmaId = turma
      e  matricula.ativa
      e  matricula.dias CONTEM o dia
      e  turma.professorId = professor      <- autorizacao NA CONSULTA
      e  turma.filialId EM escopo.permitidas
      e  aluno.ativo
      e  matricula.inicio <= hoje
     projecao FIXA: { id, name }

3. Renderizar
```

### Três decisões visíveis nesse desenho

**A autorização é parte da consulta**, não verificação anterior. Não existe forma de escrever
esta consulta esquecendo o filtro do professor — a assinatura o exige.

**A projeção é fixa e mínima.** O dado protegido nunca sai do banco. Não há mapeamento
removendo campos depois, porque o que não é buscado não pode vazar.

**Uma única consulta.** Buscar matrículas e depois os alunos, um a um, produziria dezenas de
idas ao banco — inaceitável para uma tela aberta na quadra, com rede móvel, contra um orçamento
de menos de um segundo.

### Determinação do dia

```text
diaCorrente = weekdayOf(agora)   // fuso da escola, INV-05
```

Sem isso, o professor às 22h de terça veria a lista de quarta.

---

## 8. Propriedades testáveis (PBT-01)

| Função | Propriedade | Categoria | Enforcement |
| ------ | ----------- | --------- | ----------- |
| `isValidCpf` | CPF gerado com dígito correto é aceito; alterar um dígito invalida | Invariante | PBT-03 ✅ |
| `isValidCpf` | Sequências repetidas são sempre recusadas | Invariante | PBT-03 ✅ |
| `isMinor` | A exigência muda exatamente na virada dos 18 anos | Invariante | PBT-03 ✅ |
| `priceFor` | Devolve valor apenas para quantidades presentes na tabela | Invariante | PBT-03 ✅ |
| `daysBelongToClass` | Verdadeiro se e somente se todo dia escolhido está na turma | Invariante | PBT-03 ✅ |
| `amountInForce` | Nunca devolve valor negativo | Invariante | PBT-03 ✅ |
| `amountInForce` | Estável dentro do mesmo mês | Invariante | PBT-03 ✅ |
| `amountInForce` | Antes da vigência devolve o antigo; a partir dela, o novo | Invariante | PBT-03 ✅ |
| `amountInForce` | Sem valor pendente, devolve sempre o corrente | Invariante | PBT-03 ✅ |
| `trainsOnDay` | Verdadeiro se e somente se a matrícula inclui o dia | Invariante | PBT-03 ✅ |
| Lista da aula | Aluno aparece no dia **se e somente se** sua matrícula ativa inclui aquele dia | Invariante | PBT-03 ✅ |
| Lista da aula | Nenhum registro devolvido contém campo fora de `{ id, name }` | Invariante | PBT-03 ✅ |

**A décima primeira é a formulação exata do INV-01** — e a propriedade mais importante do
projeto inteiro.

### Geradores necessários (PBT-07)

| Gerador | Restrições |
| ------- | ---------- |
| CPF | Válidos com dígito calculado, inválidos por alteração de dígito, e sequências repetidas |
| Data de nascimento | Faixa realista, com casos exatamente na virada dos 18 anos |
| Turma com dias | De 1 a 7 dias, sem repetição, com tabela de preços coerente |
| Matrícula | Dias sempre subconjunto dos da turma, e casos inválidos deliberados |
| Par valor/vigência | Com e sem pendência, e datas antes, exatamente em cima e depois da vigência |

O gerador de datas de nascimento **precisa incluir a virada exata dos 18 anos**. Um gerador de
datas aleatórias quase nunca cairia nesse ponto — que é justamente onde a regra quebra.
