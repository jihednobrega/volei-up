# Regras de Negócio — U4 Cobrança e Relatórios

**Estágio**: CONSTRUCTION — Functional Design (U4)
**Gerado em**: 2026-08-01T21:40:00Z

Numeração continua a da U3, que terminou em RN-138.

---

## 1. Vencimentos do dia

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-139** | Dia corrente | Resolvido no fuso `America/Sao_Paulo` (INV-05) |
| **RN-140** | Dia de vencimento inexistente no mês | Resolve para o último dia do mês (RN-45) |
| **RN-141** | Matrícula inativa | Não aparece em vencimentos |
| **RN-142** | Matrícula que ainda não começou | Não aparece |
| **RN-143** | Mês já quitado | A matrícula **continua aparecendo** no dia do vencimento, marcada como paga |
| **RN-144** | Lista de vencimentos | Ordenada por nome do aluno |
| **RN-145** | Nenhum vencimento hoje | Estado vazio explícito, não lista em branco |
| **RN-146** | Filial recém-criada | Recebe o texto de cobrança padrão |
| **RN-147** | Valor em vigor no mês igual a zero | **Não aparece em vencimentos** (isento) |

> **RN-143 merece explicação.** A matrícula quitada continua na lista do dia, marcada. Removê-la
> faria o dono se perguntar se esqueceu alguém — e conferir na mão, que é o trabalho que o
> sistema veio eliminar. Ver quem já pagou é parte de saber que o dia está resolvido.

> **RN-147 é a regra que protege a relação.** Cobrar um aluno bolsista é constrangedor para as
> duas partes, e o erro seria do sistema, não do dono.

---

## 2. Destinatário e mensagem

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-148** | Aluno com responsável cadastrado | Destinatário é o **responsável**, independente da idade |
| **RN-149** | Sem responsável, com telefone próprio | Destinatário é o aluno |
| **RN-150** | Telefone armazenado | Normalizado para dígitos; o link usa o formato internacional |
| **RN-151** | Link de cobrança | `wa.me` com a mensagem codificada; abre o WhatsApp do dono |
| **RN-152** | Nenhum contato disponível | Aviso leva à **ficha do aluno**, para cadastrar o telefone |
| **RN-153** | Texto da mensagem | Editável pelo dono, com marcadores substituídos no momento do aviso |
| **RN-154** | Marcador desconhecido no texto | Mantido literal, **sem quebrar** o envio |
| **RN-155** | Acionamento do aviso | Registrado em auditoria; o **envio**, não |

### RN-148 e o caso que a história não cobria

A US-16 tratava menor de idade e adulto sem responsável. Faltava o adulto **com** responsável —
comum, porque a RN-60 mantém o responsável após o aniversário.

A regra segue a razão da própria RN-60: o responsável permanece porque a relação financeira
costuma continuar. Cobrar o aluno de 18 anos enquanto o pai paga faria o pai descobrir pelo
filho.

### RN-154 e por que não validar o texto

Se o dono escrever `{aluno}` errado — `{Aluno}`, `{nome}` — o marcador fica literal na mensagem.
Feio, e ele corrige na primeira vez que vir.

A alternativa seria recusar o texto. Isso transformaria um campo livre num formulário com regras
que ele precisa aprender, para evitar um erro que se corrige sozinho ao ser visto.

### RN-155 e o que não se registra

O sistema **não envia** a mensagem — abre o WhatsApp do dono com o texto pronto. Registrar
"enviado" seria registrar uma suposição: ele pode fechar sem enviar.

Fica registrado o acionamento, com autor e data. Um registro que mente é pior que ausência de
registro.

---

## 3. Relatórios — atribuição de receita ⚠️

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-156** | Mensalidade | Conta no **mês de referência** (Q5=B, competência) |
| **RN-157** | Taxa de matrícula | Conta no **mês do recebimento** (C1=A) |
| **RN-158** | Mês de referência anterior à data de corte | Conta no **mês da data de corte**, em grupo próprio (C3=B) |
| **RN-159** | Pagamento estornado | Não entra em relatório algum (RN-121) |
| **RN-160** | Receita por turma | Soma dos pagamentos atribuídos, **nunca** preço de tabela × alunos |
| **RN-161** | Resultado do período | Receita − despesas, podendo ser negativo |
| **RN-162** | Despesa no período | Atribuída pela data em que o dinheiro saiu (RN-127) |

### A frase que explica as três atribuições

> *"Mensalidade conta pelo mês que ela cobre. A taxa conta quando entra, porque não cobre mês
> nenhum. O que veio de antes do sistema aparece junto, separado."*

Se essa frase precisar de mais de uma respiração para ser dita, a regra está errada.

### RN-157 — por que a exceção existe

A taxa **não tem mês de referência** (RN-109): ela cobre a entrada na escola. Sob competência
pura, ela não pertenceria a período nenhum e sumiria de todos os relatórios — contrariando a
US-11, que exige que a taxa seja contabilizada como receita.

### RN-158 — por que não some nem reconstrói o passado

Uma pendência de março acertada em maio é dinheiro real e precisa aparecer. Mas março ficou nas
planilhas, e o INV-07 proíbe reconstruí-lo.

Agrupar no mês do corte, com rótulo próprio, resolve os dois: o valor aparece, e o sistema
continua não afirmando nada sobre março.

---

## 4. Relatórios — recortes e apresentação

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-163** | Recortes disponíveis | Mês fechado, intervalo personalizado, e comparação com o mês anterior |
| **RN-164** | Comparação | Mês corrente **contra o anterior**, lado a lado (Q6=A) |
| **RN-165** | Alunos isentos | Contagem **e lista** no relatório (Q7=B) |
| **RN-166** | Valor deixado de arrecadar por isenção | **Não é calculado nem exibido** |

### RN-166 — uma ausência deliberada

"Deixou de arrecadar" pressupõe que o aluno isento pagaria se não fosse isento. Muitas vezes é
falso: sem a bolsa, ele não estaria na escola.

Um número que induz à conclusão errada é pior que número nenhum.

---

## 5. Inadimplência

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-167** | Mês pendente | A partir do **dia seguinte** ao vencimento (Q4=A) |
| **RN-168** | Mês com valor em vigor zero | **Nunca** é pendente (Q3=A) |
| **RN-169** | Matrícula encerrada | Não gera pendência em mês posterior ao encerramento |
| **RN-170** | Mês parcialmente pago | **É pendente**, com o valor que falta |
| **RN-171** | Meses anteriores à data de corte | Não geram pendência |
| **RN-172** | Lista de inadimplência | Ordenada pelo mês mais antigo em aberto |

### RN-167 — por que o dia seguinte

No dia do vencimento a pessoa ainda tem o dia inteiro para pagar. Marcá-la como inadimplente às
8h da manhã produziria uma lista que o dono aprenderia a desconsiderar.

### RN-168 — a isenção é por mês, não por matrícula

Consequência da D-22: a situação já é derivada mês a mês, comparando com o valor em vigor
**naquele** mês. Um aluno com bolsa em julho e mensalidade em agosto tem julho fora da cobrança e
agosto dentro.

### RN-170 — parcial é pendente

Faltando um centavo, o mês é pendente. A lista mostra **quanto falta**, não a palavra "parcial" —
mesma decisão da tela de ficha do aluno na U3.

---

## 6. Escopo e acesso

| ID | Condição | Consequência |
| -- | -------- | ------------ |
| **RN-173** | Toda consulta de relatório e cobrança | Recebe `BranchScope` |
| **RN-174** | Papel professor | Não alcança nenhuma tela, ação ou consulta desta unidade |
| **RN-175** | Dado financeiro em relatório | Nunca servido de cache (D-09) |

---

## 7. Cenários de erro

| Situação | Resposta ao dono |
| -------- | ---------------- |
| Aluno sem contato algum | "Sem telefone cadastrado" e caminho para a ficha |
| Texto de cobrança vazio | Recusado; o padrão é restaurável com um toque |
| Intervalo de datas invertido | Datas trocadas automaticamente, sem mensagem de erro |
| Período sem lançamento algum | Estado vazio explicando que não há dados naquele período |
| Data de corte não registrada | Relatórios funcionam normalmente; não há grupo de retroativos |

---

## 8. Casos de borda

| Caso | Tratamento |
| ---- | ---------- |
| Vencimento dia 31 em fevereiro | Vence no último dia do mês (RN-140) |
| Aluno com duas matrículas vencendo hoje | Duas linhas, uma por turma |
| Aluno com duas matrículas, uma isenta | Só a não isenta aparece |
| Matrícula criada hoje com vencimento hoje | Aparece |
| Mês de referência futuro | Não gera pendência |
| Turma sem pagamento no período | Aparece com zero, não some da lista |
| Comparação no primeiro mês de uso | Mês anterior aparece vazio, com explicação |

> **Turma com zero continua na lista.** Sumir faria o dono achar que a turma não existe mais.
> Zero é informação: ninguém pagou.

---

## 9. Rastreabilidade

| História | Regras |
| -------- | ------ |
| US-16 Vencimentos e aviso | RN-139 a RN-155 |
| US-17 Receita e resultado | RN-156 a RN-166 |
| US-18 Inadimplência | RN-167 a RN-172 |
