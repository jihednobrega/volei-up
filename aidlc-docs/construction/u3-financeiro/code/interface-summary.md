# Resumo da Interface — U3 Financeiro

**Estágio**: CONSTRUCTION — Code Generation, Steps 13 a 15
**Gerado em**: 2026-08-01T20:00:00Z

---

## Arquivos

| Arquivo | Papel |
| ------- | ----- |
| `src/components/app/PaymentLauncher.tsx` | Lançamento em três toques |
| `src/components/app/StudentProfile.tsx` | Ficha, histórico e estorno |
| `src/components/app/ExpenseManagement.tsx` | Despesas e resultado do mês |
| `src/app/(app)/payments/new/page.tsx` | Rota do lançamento |
| `src/app/(app)/students/[id]/page.tsx` | Rota da ficha |
| `src/app/(app)/expenses/page.tsx` | Rota das despesas |

**Alterados**: `OwnerPanel.tsx` (atalho ativado), `StudentManagement.tsx` (nome vira link),
`globals.css` (cor de atenção), `db/payments.ts` (duas consultas de apoio).

---

## O caminho de três toques

```text
tela inicial            toque 1  "Lançar pagamento"
busca de aluno          toque 2  toca no nome
lançamento              toque 3  "Confirmar"
```

Entre o toque 2 e o 3, **tudo já vem preenchido**:

| Campo | Origem | Por quê |
| ----- | ------ | ------- |
| Matrícula | Única, sem seletor | Ver abaixo |
| Mês | Primeiro em aberto (Q2=B) | Quem para o dono na quadra costuma ser quem deve |
| Valor | Em vigor **naquele** mês | RN-110 |
| Data | Hoje | Recebimento e lançamento coincidem quase sempre |
| Forma | Última usada | A escola recebe sempre do mesmo jeito |

---

## O seletor de matrícula não existe quando há uma só

Não aparece desabilitado nem pré-selecionado: **não está no DOM**.

Mesmo princípio do `WeekdayPicker` na U2 (D-16). Um controle com uma única opção é uma decisão
que o dono precisa processar sem ter decisão a tomar — e é um toque a mais no caminho de três.

A turma continua visível **como informação**, não como controle. Tem teste verificando as duas
coisas.

---

## O mês parcial mostra o valor, não a palavra

| Situação | Rótulo |
| -------- | ------ |
| `SETTLED` | "Pago" |
| `PARTIAL` | **"Faltam R$ 50,00"** |
| `OPEN` | "Em aberto" |

"Parcial" obrigaria o dono a abrir o mês para descobrir quanto falta. O valor responde na própria
lista — que é onde ele está olhando, com a família ao telefone.

O teste verifica inclusive a **ausência** da palavra "Parcial".

---

## Uma cor nova, e o motivo dela

`--color-warning: #8a5000` — âmbar escuro, 6,4:1 sobre branco.

"Faltam R$ 50,00" não é erro nem sucesso: é pendência. O âmbar claro habitual reprova em
contraste e some sob o sol da quadra, que é exatamente onde esta tela é lida.

---

## Os dois avisos compartilham um diálogo, mas não a confirmação

Ambos chegam como sucesso com carga informativa e oferecem "Lançar assim mesmo". Mas cada um
marca **sua própria bandeira**:

```typescript
pendingForm.set(
  warning.kind === 'ALREADY_SETTLED' ? 'confirmSettled' : 'confirmBeforeCutoff',
  'true',
)
```

Há teste verificando que confirmar um aviso **não** confirma o outro. Sem isso, um dono que
confirmasse um lançamento retroativo estaria, sem saber, autorizando também o de mês quitado.

---

## O pagamento estornado continua na tela

Riscado, com opacidade reduzida, e com o motivo em destaque abaixo. Sem botão de estorno.

Um histórico que se reescreve não responde a pergunta nenhuma — e responder à família é a razão
de existir da US-06.

---

## O resultado negativo é exibido como negativo

Em vermelho, com o sinal. Truncar em zero ou mostrar o módulo esconderia o prejuízo de quem
precisa reagir a ele — que é literalmente a pergunta da US-15.

---

## Detalhes de celular

| Decisão | Motivo |
| ------- | ------ |
| Seletor de **mês**, não de data | O dia não significa nada no mês de referência |
| Busca com `autoFocus` | O teclado abre junto com a tela |
| Filtro em memória | Sem ida ao servidor por tecla, no 4G da quadra |
| Atalho de pagamento em largura total | É o toque 1; não disputa atenção com "gerenciar acessos" |

---

## Testes

| Arquivo | Exemplos |
| ------- | -------: |
| `PaymentLauncher.test.tsx` | 13 |
| `StudentProfile.test.tsx` | 9 |

### Quatro verificações que travam decisões

| Verificação | O que impede |
| ----------- | ------------ |
| Sem seletor com uma matrícula | Voltar a renderizar um controle de uma opção só |
| "Faltam R$ 50,00", nunca "Parcial" | Simplificar o rótulo e esconder a informação |
| Confirmar um aviso não confirma o outro | Uma bandeira só, autorizando o que ninguém autorizou |
| Estornado continua visível | Trocar estorno por exclusão |

---

## ✅ Verificação executada

Diferente das unidades anteriores, **esta camada foi compilada e testada durante a escrita**:

```
typecheck  limpo
tests      441 passando, 32 arquivos
lint       limpo
```

Steps 13 e 14 passaram na primeira execução — o que só foi possível porque os defeitos
acumulados de U1 e U2 já tinham sido corrigidos na verificação anterior.

---

## O que não está coberto

| Item | Motivo |
| ---- | ------ |
| Ponta a ponta dos três toques | Exige banco e navegador — Playwright |
| Migração versionada | Exige banco provisionado |
