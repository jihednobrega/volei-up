# Resumo da Interface — U4 Cobrança e Relatórios

**Estágio**: CONSTRUCTION — Code Generation, Steps 13 a 15
**Gerado em**: 2026-08-03T05:00:00Z

---

## Arquivos

| Arquivo | Papel |
| ------- | ----- |
| `src/components/app/DueTodayList.tsx` | Vencimentos do dia e aviso |
| `src/components/app/ReportsView.tsx` | Resultado, turmas, inadimplência, isentos |
| `src/components/app/BillingMessageForm.tsx` | Texto da cobrança, com pré-visualização |
| `src/app/(app)/reports/page.tsx` | Rota de relatórios |
| `src/app/(app)/settings/billing-message/page.tsx` | Rota da mensagem |

**Alterados**: `OwnerPanel.tsx` (reordenado), `page.tsx` (busca vencimentos),
`RoleNavigation.tsx`, `ExpenseManagement.tsx` (rótulo), `expenses/page.tsx` (competência).

Verificação: typecheck limpo, **582 testes**, lint limpo.

---

## A tela inicial na forma final

```
1º  Vencimentos de hoje    ← muda todo dia e exige ação hoje
2º  Lançar pagamento       ← a ação mais frequente
3º  Demais atalhos         ← consulta, não tarefa
```

A ordem **não é hierarquia de importância, é de frequência de mudança**.

O resumo do mês é mais interessante de olhar e ficaria no topo numa tela pensada para
impressionar. Ele é consultado uma vez por semana; os vencimentos, todo dia — e empurrá-los para
baixo faria o dono rolar a tela para fazer a única coisa que o dia exige.

---

## Três estados de linha, e nenhum deles é "isento"

| Situação | Aparência | Ação |
| -------- | --------- | ---- |
| Em aberto, com contato | Nome, turma, valor | **Avisar** |
| Em aberto, sem contato | Idem | **Cadastrar telefone** → ficha |
| Quitado | Marcado como pago | Nenhuma |

O isento **não chega até aqui** (RN-147). A ausência acontece na consulta, não na renderização.

### A linha quitada permanece

Marcada, sem botão (RN-143). Removê-la faria o dono se perguntar se esqueceu alguém — e conferir
na mão, que é o trabalho que o sistema veio eliminar.

### Sem contato, o botão existe — e é exceção deliberada à D-16

Nas outras telas, controle sem opção válida **não é renderizado**. Aqui ele é, e leva à ficha do
aluno, porque **há uma ação útil a tomar** e ela está a um toque.

Esconder a linha faria o dono não saber que precisa cobrar aquele aluno.

---

## A mensagem é exibida antes de abrir o WhatsApp

Com o destinatário nomeado — *"Para o responsável: Maria"*.

Ela vai para a família em nome da escola, e na primeira vez o texto padrão **nunca foi conferido
pelo dono**. Ver antes de enviar é o mínimo.

O botão diz **"Abrir WhatsApp"**, não "Enviar". A diferença é honesta: o envio acontece no
aplicativo dele, e o sistema não tem como saber se aconteceu.

---

## A pré-visualização substitui a validação

Na tela do texto de cobrança, o marcador escrito errado **não é recusado** — aparece literal na
pré-visualização, atualizada a cada tecla.

É assim que o dono percebe `{Aluno}` em vez de `{aluno}`, sem o sistema precisar transformar um
campo livre num formulário com regras que ele teria que aprender (RN-154).

"Restaurar padrão" devolve o texto ao campo **sem gravar**: ele ainda precisa salvar, e assim vê
o que vai gravar antes de gravar.

---

## Um detalhe de teste que virou comentário

`userEvent` interpreta `{` como início de descritor de tecla. Os dois testes de digitação de
marcador falharam porque o texto nunca chegava ao campo.

A correção — `{{` para chave literal — ficou com o motivo escrito no teste. Sem isso, o próximo a
ler acharia que o componente estava errado.

---

## Zero e vazio dizem coisas diferentes

| Onde | Zero | Vazio |
| ---- | ---- | ----- |
| Turma sem receita | ✅ exibe `R$ 0,00` | — |
| Mês anterior sem dados | — | ✅ exibe explicação |

**Turma com zero**: sumir faria o dono achar que ela deixou de existir. Zero é informação —
ninguém pagou.

**Mês anterior vazio**: no primeiro mês de uso, três zeros afirmariam que não houve receita. A
explicação afirma o correto — não havia sistema.

---

## A linha de retroativos só aparece quando há valor

`Acertos de períodos anteriores` (RN-158) fica oculta quando é zero. Uma linha zerada permanente
treinaria o dono a ignorá-la — e ela existe justamente para chamar atenção quando aparece.

---

## Testes

| Arquivo | Exemplos |
| ------- | -------: |
| `DueTodayList.test.tsx` | 11 |
| `BillingMessageForm.test.tsx` | 9 |

### Quatro verificações que travam decisões

| Verificação | O que impede |
| ----------- | ------------ |
| Linha quitada permanece, sem botão | "Limpar" a lista removendo quem já pagou |
| Sem contato → botão leva à ficha | Esconder a linha e o dono não saber que precisa cobrar |
| Mensagem exibida antes de abrir | Enviar texto que ninguém leu |
| Marcador errado aparece literal | Acrescentar validação que recusa o texto |

---

## O que não está coberto

| Item | Motivo |
| ---- | ------ |
| `ReportsView` | Componente de servidor, sem interação — Playwright |
| Fluxo ponta a ponta do aviso | Exige banco e navegador — DT-04 |
| As nove ações da unidade | **DT-01**, adiada por decisão |
