# Resumo das Ações — U4 Cobrança e Relatórios

**Estágio**: CONSTRUCTION — Code Generation, Steps 10 a 12
**Gerado em**: 2026-08-03T04:45:00Z

---

## Arquivos

| Arquivo | Ações |
| ------- | ----: |
| `src/lib/schemas/billing.ts` | — |
| `src/lib/actions/billing.ts` | 4 |
| `src/lib/actions/reports.ts` | 5 |
| `src/lib/schemas/u4-schemas.test.ts` | 12 exemplos, 1 propriedade |

**Alterado**: `src/lib/actions/expenses.ts` — `periodSummaryAction`.

Verificação: typecheck limpo, **562 testes** passando.

---

## ⚠️ A alteração em código da U3

`periodSummaryAction` somava por `paidAt` — o dinheiro que entrou no mês. Agora usa
`revenueInPeriod`, que atribui cada pagamento ao mês que ele **cobre**.

O comentário no próprio arquivo explica que o motivo não é preferência contábil:

> Sem a mudança, esta tela e os relatórios da U4 mostrariam **dois valores diferentes para
> "receita de março"**, sem nada explicando a diferença.
>
> A U3 não estava errada. Ela respondia outra pergunta.

Consequência técnica: a ação passou a usar `findPaymentsForReport`, com faixa alargada, em vez de
`findPaymentsInPeriod`. Filtrar por `paidAt` no banco perderia o pagamento de março feito em
maio — que é justamente o caso que a competência existe para tratar.

---

## O texto padrão ganhou fonte única

Estava só na semente. Agora é `DEFAULT_BILLING_MESSAGE`, em `domain/billing.ts`, e a semente o
importa de lá.

A ação "restaurar padrão" devolve **exatamente** o mesmo texto que a instalação gravou. Com dois
literais, um dia divergiriam — e o dono restauraria um padrão que nunca foi padrão.

---

## O que a ação de cobrança **não** faz

`billingLinkAction` monta o link e devolve. Não envia, não marca como enviado, não agenda.

O registro em auditoria diz `billingReminderRequested`, não `sent` (RN-155). O dono pode fechar o
WhatsApp sem enviar, e o sistema não tem como saber — **um registro que mente é pior que ausência
de registro**.

### O link é montado no servidor

O telefone do responsável é dado pessoal e não precisa estar no HTML de uma lista que o navegador
guarda. Só a URL pronta atravessa.

Na lista de vencimentos, o que chega à interface é o booleano `hasContact` — não o telefone.

---

## A falta de contato volta como sucesso

```typescript
return success<MissingContact>({ kind: 'NO_CONTACT', studentId, studentName })
```

Não deu erro nenhum: falta um dado que o dono cadastra em um toque (RN-152). A interface leva à
ficha do aluno.

Mesmo padrão dos avisos da U3 e do conflito de horário da U2.

---

## `duesTodayAction` filtra em memória, e é obrigatório

O filtro de vencimento **não pode** acontecer no banco: ele depende de `amountInForce`, que é
derivação com data de referência (RN-110).

Ordem no código:

1. busca matrículas ativas da filial
2. **filtra por `isDueOn`** — isento sai aqui (RN-147)
3. busca os pagamentos do mês só de quem sobrou, em lote

O passo 3 depois do 2 evita consultar pagamento de quem nem vence hoje.

---

## A matrícula quitada continua na lista

`settled: true`, sem botão de aviso (RN-143). Removê-la faria o dono se perguntar se esqueceu
alguém — e conferir na mão, que é o trabalho que o sistema veio eliminar.

---

## Intervalo de datas invertido é corrigido em silêncio

O dono errou a ordem, não os valores. Recusar seria pedir que ele repita a digitação para
descobrir o óbvio.

Está no `transform` do schema, com o motivo escrito.

---

## Testes

| Grupo | Exemplos | Propriedades |
| ----- | -------: | -----------: |
| Texto de cobrança | 6 | — |
| Período do relatório | 3 | — |
| Link de cobrança | 2 | — |
| Fronteira schema ↔ renderização | — | 1 |

### A propriedade que liga validação e renderização

Todo texto que o schema **aceita**, `renderTemplate` consegue processar.

Se o schema aceitasse algo que a renderização não suporta, o dono salvaria um texto que quebraria
na hora de cobrar — com o pai do aluno esperando.

### Três verificações que travam decisões

| Verificação | O que impede |
| ----------- | ------------ |
| Marcador errado é **aceito** | Transformar campo livre em formulário com regras |
| Texto vazio é recusado | Mensagem em branco chegando à família |
| Intervalo invertido é corrigido | Recusa que só faz o dono redigitar |

---

## ⚠️ O que continua sem teste

As nove ações desta unidade entram na **DT-01** — a camada de ações sem cobertura, adiada por
decisão em 01/08.

Elas têm mais lógica que as anteriores: ordem de filtros, atribuição de período, resolução de
destinatário. A parte de regra está coberta no domínio; a **orquestração**, não.
