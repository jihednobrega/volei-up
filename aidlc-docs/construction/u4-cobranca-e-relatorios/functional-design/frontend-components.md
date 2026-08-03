# Componentes de Interface — U4 Cobrança e Relatórios

**Estágio**: CONSTRUCTION — Functional Design (U4)
**Gerado em**: 2026-08-01T21:40:00Z

---

## 1. Rotas

| Rota | Estado | História |
| ---- | ------ | -------- |
| `/` | **Alterada** — vencimentos do dia em primeiro | US-16, US-19 |
| `/reports` | Nova | US-17, US-18 |
| `/settings/billing-message` | Nova | US-16 (Q1=C) |
| `/expenses` | **Alterada** — receita passa a competência | C2=A |

Todas exclusivas do dono. `requireOwner` na página e de novo em cada ação (RN-174).

---

## 2. A tela inicial na entrega final

Ela foi crescendo unidade a unidade. Esta é a forma final, decidida na Q8=A:

```text
+--------------------------------------------------+
|  VENCIMENTOS DE HOJE                    (1o)     |
|                                                  |
|  Joaozinho     Intermediaria   R$ 150,00 [Avisar]|
|  Maria         Avancada        R$ 180,00  pago   |
|  Pedro         Iniciante       R$ 120,00 [Avisar]|
+--------------------------------------------------+
|  [ Lancar pagamento ]                   (2o)     |
+--------------------------------------------------+
|  Relatorios   Despesas   Alunos   Turmas  (3o)   |
+--------------------------------------------------+
```

### Por que vencimentos vem antes do atalho

É a **única coisa da tela que muda todo dia e exige ação hoje**. O atalho de lançamento não
muda; o resumo do mês é consulta, não tarefa.

Colocar o resumo em primeiro empurraria para baixo o que ele precisa ver diariamente.

### A linha já paga continua na lista

Marcada, sem botão (RN-143). Removê-la faria o dono se perguntar se esqueceu alguém — e conferir
na mão, que é o trabalho que o sistema veio eliminar.

---

## 3. `DueTodayList` — a lista de vencimentos

### Estados de cada linha

| Situação | Aparência | Ação |
| -------- | --------- | ---- |
| Em aberto, com contato | Nome, turma, valor | **Avisar** |
| Em aberto, sem contato | Nome, turma, valor, "sem telefone" | **Cadastrar telefone** |
| Quitado | Nome, turma, valor, marca de pago | Nenhuma |

⚠️ **Isento não tem estado aqui** — ele não chega à lista (RN-147). A ausência acontece na
consulta, não na renderização.

### O botão sem contato leva à ficha

Decisão da Q9=C, e é a exceção ao padrão da D-16.

Nas outras telas, o controle sem opção válida **não existe**. Aqui ele existe e leva à ficha do
aluno, porque **há uma ação útil a tomar** e ela está a um toque. Esconder a linha faria o dono
não saber que precisa cobrar aquele aluno.

---

## 4. `BillingButton` — o aviso

```text
toque -> resolve destinatario  (RN-148, RN-149)
      -> renderiza o texto com os dados
      -> abre wa.me em nova aba
      -> registra o acionamento
```

O link é montado no servidor, não no navegador: o telefone do responsável é dado pessoal e não
precisa estar no HTML de uma lista.

### O que o botão **não** faz

Não envia. Não marca como enviado. Não agenda.

O rótulo é **"Avisar"**, não "Enviar" — a diferença é honesta: o envio acontece no WhatsApp do
dono, e o sistema não tem como saber se aconteceu.

---

## 5. `/settings/billing-message` — o texto da cobrança

Tela nova, decorrente da Q1=C.

```text
+--------------------------------------------------+
|  Mensagem de cobranca                            |
|                                                  |
|  [ area de texto, multilinha ]                   |
|                                                  |
|  Marcadores: {aluno} {valor} {vencimento}        |
|              {turma} {mes}                       |
|                                                  |
|  PRE-VISUALIZACAO                                |
|  "Ola! Passando para lembrar da mensalidade do   |
|   Joaozinho, no valor de R$ 150,00, com          |
|   vencimento em 10/03..."                        |
|                                                  |
|  [ Restaurar padrao ]        [ Salvar ]          |
+--------------------------------------------------+
```

### A pré-visualização usa dados de exemplo

Nome e valor fictícios, atualizados a cada tecla. O dono **vê a mensagem** em vez de imaginar
como ficará — e é assim que ele percebe um marcador escrito errado, sem o sistema precisar
recusar o texto (RN-154).

### "Restaurar padrão" existe por um motivo

Quem apaga tudo e não sabe o que escrever fica travado. Um toque devolve o texto inicial.

---

## 6. `/reports` — a tela de relatórios

Ordem das seções, de cima para baixo:

```text
1  RESULTADO DO MES CORRENTE
     receita, despesa, resultado

2  RECEITA POR TURMA                    <- responde a pergunta do criterio
     Intermediaria   R$ 2.400,00
     Avancada        R$ 1.800,00
     Iniciante       R$   960,00

3  INADIMPLENCIA
     Pedro    Iniciante   marco    faltam R$ 120,00
     Ana      Avancada    fevereiro         R$ 180,00

4  ISENTOS
     3 alunos: Lucas, Bruna, Rafael

5  OUTROS PERIODOS
     [ Mes anterior ]  [ Intervalo ]  [ Comparar ]
```

### O mês corrente já vem selecionado

O critério de conclusão é responder *"quanto a turma X gerou este mês?"* em menos de um minuto.
Com o mês pré-selecionado e todas as turmas listadas, a resposta está na tela **sem nenhum toque
além de abrir**.

Os recortes ficam na seção 5, para quem precisar deles.

### Turma sem receita aparece com zero

Não some da lista. Sumir faria o dono achar que a turma deixou de existir; zero é informação —
ninguém pagou.

### A inadimplência mostra o valor, não a palavra

"Faltam R$ 120,00", como na ficha do aluno da U3. Mesma decisão, mesma razão: o valor responde na
lista; "parcial" obriga a abrir.

---

## 7. O grupo de retroativos

Quando houver pagamento atribuído ao mês do corte pela RN-158:

```text
RESULTADO DE MARCO
  Receita do mes ................. R$ 5.160,00
  Acertos de periodos anteriores .. R$   450,00     <- rotulo proprio
  Despesas ....................... R$ 3.200,00
  Resultado ...................... R$ 2.410,00
```

A linha só aparece quando há valor. Uma linha zerada permanente treinaria o dono a ignorá-la.

---

## 8. Comparação entre meses

```text
+---------------------------+---------------------------+
|  MARCO                    |  FEVEREIRO                |
|  Receita   R$ 5.160,00    |  Receita   R$ 4.800,00    |
|  Despesa   R$ 3.200,00    |  Despesa   R$ 3.100,00    |
|  Resultado R$ 1.960,00    |  Resultado R$ 1.700,00    |
|            +R$ 260,00     |                           |
+---------------------------+---------------------------+
```

Duas colunas cabem na tela do celular. Seis meses exigiriam gráfico ou rolagem lateral — e
rolagem numa tela de números é onde a leitura se perde.

**No primeiro mês de uso**, a coluna anterior aparece vazia com explicação, não com zeros. Zero
afirma que não houve receita; vazio afirma que não havia sistema.

---

## 9. Componentes reaproveitados

| Componente | Uso |
| ---------- | --- |
| `AmountField` | Nenhum — a U4 não tem entrada de valor |
| `Modal`, `Button`, `Field`, `EmptyState` | Configuração e estados vazios |
| `formatBRL` | Toda exibição monetária |

A U4 é a primeira unidade que **quase não coleta entrada**. Ela lê e apresenta — o que muda o
perfil de risco: menos validação, mais atenção ao que é exibido e a quem.

---

## 10. Acessibilidade e toque

Mesmos requisitos das unidades anteriores. Específicos daqui:

| Decisão | Motivo |
| ------- | ------ |
| Tabelas de relatório com cabeçalho semântico | Leitor de tela anuncia a coluna |
| Valores com `tabular-nums` | Alinhamento na vertical, leitura em coluna |
| Link de aviso abre em nova aba | Não perde o contexto da lista |
| Contraste conferido no verde e no vermelho de resultado | Sol da quadra |

---

## 11. Rastreabilidade

| História | Componentes |
| -------- | ----------- |
| US-16 | `DueTodayList`, `BillingButton`, `/settings/billing-message` |
| US-17 | `/reports` seções 1, 2, 4, 5 |
| US-18 | `/reports` seção 3 |
| US-19 | Tela inicial completa |
