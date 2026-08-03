# Perguntas de Esclarecimento — Functional Design (U2)

**Estágio**: CONSTRUCTION — Functional Design (esclarecimento)
**Criado em**: 2026-07-31T19:04:51Z

---

## Contradição: Q3=A e Q4=B não podem coexistir

### O problema

| Resposta | O que determina |
| -------- | --------------- |
| **Q3 = A** | Alteração de valor no meio do mês vale **a partir do mês seguinte**. O mês corrente mantém o valor antigo |
| **Q4 = B** | A matrícula guarda **apenas o valor corrente**. Sem data de vigência |

Se a matrícula guarda só um valor e ele é sobrescrito no dia 15, então **o mês corrente passa a
valer o valor novo** — exatamente o que a Q3=A determina que não aconteça.

Concretamente: Joãozinho paga R$ 150. No dia 15 de março o dono muda para R$ 250. Ao consultar
quem deve em março, o sistema mostraria R$ 250 — mas a regra combinada diz que março ainda é
R$ 150.

### ⚠️ Onde eu errei

Minha recomendação da Q4 argumentou que *"o passado fica preservado, porque o relatório soma
pagamentos"*. Isso é verdade — **para meses já pagos**.

O que não considerei foi o **mês corrente ainda em aberto**. Nele não existe pagamento
registrado para consultar, e o valor devido precisa vir de algum lugar. Sem data de vigência,
esse lugar é o valor corrente da matrícula — que acabou de mudar.

A Q3=A exige que o sistema saiba **desde quando** o valor vale. Eu mesmo escrevi essa
consequência na recomendação da Q3 e não a levei para a Q4.

---

### Clarification Question 1

Como resolver?

A) **Manter a Q3=A e adotar a Q4=A** — a matrícula guarda o valor corrente **e a data a partir da qual ele vale**. Alterar no meio do mês grava o novo valor com vigência no primeiro dia do mês seguinte, preservando o anterior até lá

B) **Manter a Q4=B e mudar a Q3 para B** — o valor novo vale imediatamente, inclusive no mês corrente. Sem data de vigência, sem complexidade extra

C) **Manter Q3=A e Q4=B, com regra operacional** — o sistema aplica imediatamente, e o dono é orientado a só alterar valores na virada do mês

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** É a única que preserva as duas decisões que você já tomou, e custa
> **duas colunas** na matrícula — valor pendente e data de vigência —, sem entidade nova nem
> tela nova. A interface muda em uma frase: *"o novo valor passa a valer em 1º de abril"*.
>
> **Sobre a opção B**: é legítima e mais simples. Mas troca a regra que você escolheu por
> outra, e a que você escolheu tem uma razão prática — é a que o dono consegue explicar num
> WhatsApp. Mudar o valor no meio do mês e cobrar o novo já gera a conversa difícil que a Q3=A
> evitava.
>
> **Sobre a opção C**: é a mais barata em código e a mais cara na prática. Depende da
> disciplina de um usuário com pouca familiaridade técnica, operando com pressa entre uma turma
> e outra. Ele vai alterar no dia 15 — e o sistema vai cobrar errado sem avisar ninguém.

---

## As demais respostas estão registradas e sem ambiguidade

| Questão | Resposta | Efeito |
| ------- | -------- | ------ |
| 1 — CPF | **A** | Apenas dígitos, com validação de dígito verificador |
| 2 — Irmãos | **A** | Responsável repetido por aluno, sem entidade própria |
| 5 — Conflito de horário | **B** | Avisa e permite |
| 6 — Início da matrícula | **B** | Data informada pelo dono, podendo ser retroativa |
| 7 — Encerramento | **A** | Na data informada |
| 8 — Turma sem professor | **A** | Professor opcional |

---
