# Modelo de Lógica de Negócio — U4 Cobrança e Relatórios

**Estágio**: CONSTRUCTION — Functional Design (U4)
**Gerado em**: 2026-08-01T21:40:00Z

---

## 1. Funções puras do domínio

Camada `src/lib/domain/`. Sem E/S, sem leitura de relógio (D-02).

### `billing.ts`

| Função | Entrada | Saída | Regra |
| ------ | ------- | ----- | ----- |
| `resolveDueDate` | dia de vencimento, mês | data | RN-140 |
| `isDueOn` | matrícula, valor em vigor, data | booleano | RN-139 a RN-147 |
| `recipientOf` | aluno com dados de responsável | `Recipient \| null` | RN-148, RN-149, RN-152 |
| `renderTemplate` | texto, dados | texto | RN-153, RN-154 |
| `buildWhatsAppLink` | telefone, mensagem | URL | RN-150, RN-151 |

### `delinquency.ts`

| Função | Entrada | Saída | Regra |
| ------ | ------- | ----- | ----- |
| `isOverdue` | mês, dia de vencimento, referência | booleano | RN-167 |
| `pendingMonths` | matrícula, pagamentos, corte, referência | lista de meses pendentes | RN-167 a RN-172 |

### `reporting.ts`

| Função | Entrada | Saída | Regra |
| ------ | ------- | ----- | ----- |
| `attributionMonth` | pagamento, data de corte | mês | **RN-156 a RN-158** |
| `revenueByClass` | pagamentos, período, corte | mapa turma → centavos | RN-160 |
| `revenueInPeriod` | pagamentos, período, corte | centavos | RN-156 a RN-159 |
| `comparePeriods` | dois resumos | diferença absoluta e relativa | RN-164 |
| `countExempt` | matrículas, mês | contagem e lista | RN-165 |

---

## 2. A função que concentra a decisão: `attributionMonth`

Toda a visão de competência passa por aqui. É a função que responde **em qual mês este pagamento
aparece**.

```text
entrada:  pagamento (tipo, mês de referência, data de recebimento)
          data de corte (ou ausente)
saída:    mês de atribuição

  se tipo = TAXA_MATRICULA        -> mês de paidAt          (RN-157)
  se mês de referência < corte    -> mês do corte           (RN-158)
  senão                            -> mês de referência      (RN-156)
```

### Por que as duas exceções vêm antes da regra

A ordem não é estética. A taxa **não tem** mês de referência — avaliá-la pela regra geral
produziria `null` e ela sumiria da soma. A verificação de tipo tem que vir primeiro.

E o corte precisa vir antes da regra geral pelo mesmo motivo: a regra geral devolveria março, e
março é o que o INV-07 proíbe afirmar.

### Sem data de corte registrada

Estado normal em homologação. A segunda condição é ignorada e tudo segue pela regra geral — o
sistema não inventa uma fronteira que ainda não existe.

---

## 3. `recipientOf` — a função de maior consequência ⚠️

```text
entrada:  aluno (telefone, dados do responsável)
saída:    { tipo: 'RESPONSAVEL' | 'ALUNO', nome, telefone }  ou  null

  tem telefone de responsável?  -> responsável
  tem telefone próprio?          -> aluno
  senão                          -> null
```

⚠️ **A idade não é consultada em lugar nenhum desta função.**

Parece contra-intuitivo, e é deliberado. A RN-60 mantém o responsável depois dos 18 anos porque a
relação financeira costuma continuar. Consultar a idade aqui mandaria a cobrança para o aluno
recém-adulto enquanto o pai continua pagando.

Se um dia alguém acrescentar `if (isAdult(...))` aqui, o efeito não é um teste vermelho — é uma
cobrança no telefone errado. Vai ter propriedade cobrindo isso.

---

## 4. `isDueOn` — a ordem das condições

```text
  matrícula ativa?                    -> senão, falso     (RN-141)
  já começou?                         -> senão, falso     (RN-142)
  valor em vigor no mês > 0?          -> senão, falso     (RN-147)  <- isento sai aqui
  dia resolvido == dia da referência? -> resposta         (RN-139, RN-140)
```

O filtro de isenção vem **antes** do cálculo de data. Não é otimização: é garantia de que
nenhum caminho alcança a comparação de data com um isento.

---

## 5. Fluxo crítico — vencimento e aviso (US-16)

```text
TELA INICIAL (dono)
   |
   +-- "Vencimentos de hoje"                      (RN-144, ordem por nome)
   |     |
   |     +-- [nome] [turma] [valor] [situação]
   |            |
   |            +-- ja pago      -> marcado, sem botao    (RN-143)
   |            +-- em aberto    -> botao "Avisar"
   |                                   |
   |                                   v
   |                          RESOLVE DESTINATARIO        (RN-148, RN-149)
   |                                   |
   |            +----------------------+----------------------+
   |            |                                             |
   |       tem contato                                   sem contato
   |            |                                             |
   |            v                                             v
   |     abre wa.me com mensagem pronta               leva a ficha do aluno
   |     registra acionamento em auditoria            para cadastrar telefone
   |                                                        (RN-152)
```

O sistema **não envia**. Ele abre o WhatsApp do dono com o texto pronto; o envio é dele, no
aplicativo dele.

---

## 6. Fluxo — "quanto a turma X gerou este mês?"

Critério de conclusão da U4: menos de um minuto.

```text
TELA INICIAL -> "Relatorios"                       toque 1
RELATORIOS   -> mes corrente ja selecionado
                receita por turma na primeira secao
                                                   leitura direta
```

Sem escolher período, sem escolher turma: o mês corrente já vem, e todas as turmas aparecem
listadas. A pergunta se responde **sem nenhum toque além de abrir a tela**.

Os recortes — intervalo personalizado e comparação — ficam abaixo, para quem precisar.

---

## 7. Propriedades verificáveis

| # | Propriedade | Por que importa |
| - | ----------- | --------------- |
| P-11 | Matrícula com valor zero no mês **nunca** aparece em vencimento nem em pendência | RN-147, RN-168 |
| P-12 | Matrícula encerrada não gera pendência em mês posterior ao encerramento | RN-169 |
| P-13 | `recipientOf` devolve o responsável sempre que houver telefone dele, **em qualquer idade** | RN-148 |
| P-14 | Soma das receitas por turma = receita total do período | RN-160 |
| P-15 | Nenhum pagamento é atribuído a mês anterior à data de corte | RN-158 |
| P-16 | Todo pagamento não estornado é atribuído a **exatamente um** mês | RN-156 a RN-159 |
| P-17 | `renderTemplate` nunca falha, qualquer que seja o texto | RN-154 |
| P-18 | `resolveDueDate` sempre devolve dia existente no mês | RN-140 |

### P-16 é a que sustenta o relatório

Se um pagamento pudesse cair em dois meses, a soma dos meses seria maior que a receita real. Se
pudesse cair em nenhum — o caso da taxa sem a exceção da RN-157 —, seria menor.

É a propriedade que garante que os números fecham.

### P-13 protege a decisão mais fácil de "corrigir"

Alguém revisando `recipientOf` vai achar natural acrescentar uma verificação de idade. Parece
mais correto. A propriedade falha, e o comentário explica por quê.

---

## 8. Geradores necessários

| Gerador | Produz |
| ------- | ------ |
| `enrollmentWithDueDay` | Matrículas com vencimento 1 a 31, incluindo 29, 30 e 31 |
| `monthWithFewDays` | Fevereiro comum e bissexto, e meses de 30 dias |
| `studentContacts` | As quatro combinações de telefone: ambos, só responsável, só aluno, nenhum |
| `paymentMix` | Mensalidades, taxas e retroativos misturados, com estornos |
| `templateText` | Textos com marcadores válidos, inválidos e ausentes |

O gerador `studentContacts` cobre as quatro combinações porque três delas têm regra distinta e a
quarta é o caso sem destinatário — nenhuma é preenchimento.

---

## 9. Fronteiras

| Consome da U3 | Para |
| ------------- | ---- |
| `settlementOf` | Situação de cada mês na inadimplência |
| `amountInForce` | Valor em vigor no mês, para isenção e cobrança |
| `totalReceived`, `totalSpent`, `periodResult` | Resultado do período |
| `isBeforeCutoff` | Atribuição do retroativo |

**Nada disso é reimplementado.** Se precisar de variação, a função é alterada na U3.

| Altera na U3 | O quê |
| ------------ | ----- |
| `periodSummaryAction` | Passa a usar `attributionMonth` (C2=A) |
| Página `/expenses` | Passa a exibir receita por competência |

⚠️ A segunda linha é alteração em código já entregue e aprovado. Está registrada aqui, no
`domain-entities.md` e no plano de código — não acontece em silêncio.
