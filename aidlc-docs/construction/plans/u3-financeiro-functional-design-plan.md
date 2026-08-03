# Plano de Functional Design — U3 Financeiro

**Estágio**: CONSTRUCTION — Functional Design
**Unidade**: U3 Financeiro
**Gerado em**: 2026-08-01T01:15:00Z

---

## 1. Contexto da unidade

| | |
| --- | --- |
| **Objetivo** | Registrar o dinheiro que entra e o que sai |
| **Histórias** | US-06, US-11, US-14, US-15 |
| **História crítica** | **US-14 — Lançar pagamento pelo celular** |
| **Componentes** | C-09 Receitas · C-10 Despesas |
| **Invariante estabelecido** | **INV-07 — data de corte** |
| **Produção** | ✅ Sim — a entrada em produção desta unidade **é** a data de corte |

### O que muda de natureza nesta unidade

Nas unidades anteriores, um erro produzia uma tela confusa. Aqui, um erro produz **um número
errado num relatório que o cliente confere**. É a primeira unidade em que o dano é ao dinheiro
e à confiança, não à usabilidade.

Duas consequências práticas, herdadas e reforçadas:

1. **Migração, não recriação.** A U2 está em produção com dados reais. Toda alteração de
   esquema aqui é migração versionada.
2. **A data de corte é contratual.** A partir dela o sistema é a fonte de verdade; o que ficou
   nas planilhas não é responsabilidade do sistema (INV-07).

### Contratos herdados que esta unidade não pode violar

| # | Contrato | Origem |
| - | -------- | ------ |
| 1 | Dinheiro é inteiro em centavos, em todas as camadas | INV-04, D-01 |
| 2 | Nenhuma função de domínio lê o relógio | D-02 |
| 3 | Toda consulta operacional recebe `BranchScope` | INV-08, D-04 |
| 4 | O professor **não alcança nada** desta unidade | INV-06, D-03 |
| 5 | Valor exibido é derivado por `amountInForce`, nunca lido direto | D-18 |
| 6 | Dado financeiro nunca vem de cache | D-09 |
| 7 | Toda gravação registra autor, data e alvo em auditoria | SECURITY-13 |
| 8 | Entrada monetária irreconhecível é recusada, nunca convertida a zero | RN-39 |

---

## 2. Passos

### Step 1 — Contexto e fronteiras

- [x] Ler `unit-of-work.md` (seção U3) e o mapa de histórias
- [x] Relacionar as 4 histórias aos componentes C-09 e C-10
- [x] Delimitar o que **não** é desta unidade (vencimentos e relatórios são U4)

### Step 2 — Modelo de domínio

- [x] Entidade `Payment` — vínculo, valor, data, forma, mês de referência, tipo
- [x] Entidade `Expense` — descrição, valor, data, categoria
- [x] Entidade `ExpenseCategory` — lista inicial e criação pelo dono
- [x] Relacionamentos com `Enrollment`, `Student` e `Branch`
- [x] Índices para as consultas de histórico e de situação do mês

### Step 3 — Regras de negócio

- [x] Regras de lançamento de pagamento (RN-104 em diante)
- [x] Regras de situação do mês de referência
- [x] Regras da taxa de matrícula
- [x] Regras de despesa e categoria
- [x] Regras de correção e estorno
- [x] Regras de escopo de filial aplicadas ao financeiro

### Step 4 — Propriedades verificáveis

- [x] Somatória exata em qualquer conjunto de pagamentos (sem desvio de centavos)
- [x] Situação do mês derivada é consistente com o conjunto de pagamentos
- [x] Nenhuma projeção financeira alcançável pelo papel professor
- [x] Resultado do período = receitas − despesas, em centavos

### Step 5 — Fluxo crítico da US-14

- [x] Desenhar o caminho de três toques a partir da tela inicial
- [x] Definir o comportamento quando o aluno tem duas matrículas
- [x] Definir origem e edição do valor sugerido

### Step 6 — Artefatos

- [x] `aidlc-docs/construction/u3-financeiro/functional-design/domain-entities.md`
- [x] `.../functional-design/business-rules.md`
- [x] `.../functional-design/business-logic-model.md`
- [x] `.../functional-design/frontend-components.md`

---

## 3. Perguntas

Responda preenchendo a letra após cada `[Answer]:`. Se nenhuma opção servir, escolha a última
e descreva.

As perguntas estão em ordem de impacto: as quatro primeiras mudam o modelo de dados, e mudá-las
depois custaria migração em produção.

---
**Legenda**: 🔵 = a resposta descreve como a **escola funciona**, não como o sistema deveria
funcionar — vale confirmar com o cliente antes de responder. ⚠️ = maior risco desta unidade.

---

## Question 1 — Pagamento parcial 🔵

A escola recebe pagamento parcial? Exemplo: a mensalidade é R$ 150,00 e a família paga R$ 100,00
agora e o resto depois.

A) **Sim, é comum** — o sistema registra cada pagamento e a situação do mês pode ser "parcial",
mostrando quanto falta

B) **Sim, acontece**, mas basta registrar os dois lançamentos — a situação do mês é simples
(pago ou em aberto) e o dono confere os valores olhando

C) **Não** — quem paga, paga o valor cheio; o sistema pode assumir um pagamento por mês

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A**, com a situação **derivada** — comparando a soma dos pagamentos daquele mês
> com o valor em vigor da matrícula. Não é campo armazenado, é a mesma técnica do `amountInForce`
> (D-18).
>
> A opção B tem uma falha concreta: um mês com R$ 100,00 de R$ 150,00 apareceria como **pago**, e
> a diferença sumiria em silêncio. O dono só descobriria conferindo valor por valor — que é
> exatamente o trabalho que a planilha já não dava conta de fazer.
>
> ⚠️ Confirme com o cliente antes: se a resposta for C de verdade, a opção A acrescenta um
> conceito que ninguém vai usar.

---

## Question 2 — Mês de referência

O mês de referência é o mês que a mensalidade cobre — pode ser diferente do mês em que o dinheiro
foi recebido. Como o sistema deve preenchê-lo no lançamento rápido?

A) Sugere o **mês corrente** e o dono pode trocar

B) Sugere o **primeiro mês em aberto** daquela matrícula — quem está atrasado é acertado na ordem
certa sem o dono pensar

C) **Não sugere nada** — o dono escolhe sempre

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B**, com o mês corrente como padrão quando não houver nada em aberto.
>
> Quem para o dono na quadra para pagar é, com frequência, quem está atrasado. Sugerir o mês
> corrente atribuiria o pagamento ao mês errado — e a lista de inadimplentes da U4 continuaria
> apontando o mês antigo, com o dono jurando que recebeu.
>
> Depende da Question 1: "primeiro mês em aberto" só existe se houver como derivar a situação.

---

## Question 3 — Pagamento repetido no mesmo mês

O dono lança um pagamento para uma matrícula e um mês que **já têm pagamento registrado**.

A) **Bloqueia** — aquele mês já está pago

B) **Avisa e deixa confirmar** — mostra o pagamento que já existe e pergunta se é para lançar
assim mesmo

C) **Aceita sem comentar** — pode ser complemento de pagamento parcial ou correção

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B**, pelo mesmo motivo do conflito de horário na matrícula (D-17, RN-83).
>
> A opção A quebra dois casos legítimos de uma vez: o complemento de pagamento parcial e a
> correção. E o dono não teria como contornar — voltaria à planilha para registrar o que o
> sistema recusou.
>
> A opção C perde a chance de pegar o engano mais comum: lançar duas vezes o mesmo pagamento por
> não lembrar se já tinha lançado.

---

## Question 4 — Lançamento errado ⚠️ 🔵

Um pagamento lançado errado precisa ser desfeito. Qual comportamento você quer?

A) **Estorno** — o lançamento errado continua visível, marcado como estornado e com o motivo;
nada some do histórico

B) **Exclusão** — some da tela, mas fica registrado na auditoria quem excluiu e quando

C) **Edição livre** — o dono corrige o valor ou a data direto no lançamento

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A**, pelo mesmo princípio da RN-61, que impede excluir aluno com histórico
> financeiro: **um total que o cliente já conferiu não pode mudar depois de conferido**.
>
> Com B ou C, o relatório de março muda em abril e ninguém consegue explicar por quê. Com A, o
> relatório de março continua igual e a correção aparece como um evento datado.
>
> O custo de A é real: uma tela um pouco mais densa e o dono precisando entender a palavra
> "estornado". Vale confirmar se ele prefere isso a um histórico que se reescreve.

---

## Question 5 — Taxa de matrícula

A taxa é paga uma vez, na entrada do aluno, e precisa aparecer separada das mensalidades.

A) É um **pagamento como os outros**, com tipo diferente ("taxa de matrícula") e **sem mês de
referência**

B) É um **campo da própria matrícula** — valor da taxa e se já foi paga

C) É um **lançamento avulso**, sem vínculo com matrícula, só com o aluno

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Mantém um único caminho de somatória: todo dinheiro que entra é um
> pagamento, e o tipo separa o que precisa aparecer separado.
>
> A opção B esconderia a taxa do histórico do aluno — que é justamente a tela da US-06, onde o
> dono responde à família que questiona uma cobrança.
>
> A opção C perderia a qual turma a taxa se refere, e o relatório por turma da U4 ficaria
> incompleto.

---

## Question 6 — Formas de pagamento 🔵

Quais formas a escola recebe hoje? A lista pode mudar depois; a pergunta é sobre o que já entra
pronto.

A) PIX, dinheiro, cartão e transferência

B) Só PIX e dinheiro

C) PIX, dinheiro, cartão de débito, cartão de crédito e transferência — separando os dois cartões

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Cobre o uso comum sem alongar a lista, que no celular vira rolagem.
>
> A opção C só se paga se a escola acompanhar taxa da maquininha por bandeira — o que não está no
> escopo. Separar débito de crédito sem esse uso é campo a mais para o dono escolher em pé, na
> quadra.

---

## Question 7 — Data do pagamento

O dono recebe no sábado e lança na segunda. O que a data do pagamento deve representar?

A) A data em que o **dinheiro entrou** — o dono informa, e o sistema sugere hoje

B) A data do **lançamento** — automática, sem o dono pensar nisso

C) **As duas**, gravadas separadamente

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A** — e a opção C, na prática, já existe.
>
> O `AuditLog` construído na U1 grava quando cada lançamento foi criado e por quem. A data do
> recebimento é a única que o dono precisa informar; a do lançamento o sistema já tem, sem
> acrescentar campo nem pergunta na tela.
>
> A opção B tornaria o relatório do mês dependente de quando o dono lembrou de lançar.

---

## Question 8 — Categorias de despesa 🔵

Quais categorias já devem vir cadastradas?

A) Aluguel de quadra, material esportivo, professores, transporte, marketing, outros

B) Aluguel de quadra, material, pagamento de professores, outros — lista curta, o dono cria o
resto conforme precisa

C) Nenhuma — o dono cria todas desde o início

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** Uma lista curta que acerta o essencial e não obriga o dono a rolar para
> encontrar a categoria certa.
>
> A opção C tem um custo escondido: o primeiro lançamento de despesa vira uma tarefa de
> configuração, e o dono adia. A opção A chuta categorias que podem não existir na escola —
> "marketing" e "transporte" são suposições minhas, não informação do cliente.

---

## Question 9 — Despesa de unidade ou geral

Uma despesa pertence a uma unidade específica (aluguel da quadra do Centro) ou pode ser geral da
escola (contador, marketing)?

A) **Toda despesa pertence a uma unidade** — se for geral, o dono escolhe em qual lançar

B) Pode ser de uma unidade **ou geral**, e a geral aparece no resultado consolidado

C) Como só existe uma unidade hoje, **decida pelo mais simples**

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Mantém o INV-08 sem exceção: todo dado operacional pertence a exatamente
> uma unidade.
>
> A opção B é mais fiel à realidade contábil, mas abre um caso especial em toda consulta
> financeira e um conceito novo de "resultado consolidado" — sobre um recurso multiunidade que o
> **cliente nunca pediu** e que já cresceu o escopo. Registro como risco assumido: se a escola
> abrir a segunda unidade e tiver despesas realmente compartilhadas, isto vira ajuste.

---

## Question 10 — Lançamento anterior à data de corte

O sistema deve aceitar pagamento referente a um mês **anterior à data de corte** — período que
ficou nas planilhas?

A) **Não** — antes da data de corte o sistema não tem responsabilidade, e aceitar misturaria as
duas fontes

B) **Sim, com aviso** — pode ser útil para acertar uma pendência antiga

C) **Sim, sem restrição**

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B**, com uma condição: o relatório precisa conseguir distinguir esses
> lançamentos dos demais.
>
> A opção A é mais limpa no papel e falha no primeiro caso real: uma família acerta em maio uma
> pendência de março, e o dono não tem onde registrar — volta para a planilha, que é o que o
> sistema veio substituir.
>
> Sem a condição, porém, a opção B corrói o INV-07: o relatório passaria a misturar o período que
> o sistema garante com o que ele não garante.

---

## Question 11 — Início do lançamento rápido

O dono está na quadra, o pai chega e diz "paguei o do Joãozinho". Por onde ele começa?

A) Busca pelo **nome do aluno**, e o sistema mostra as matrículas dele

B) Escolhe a **turma** e depois o aluno dentro dela

C) Vê uma lista dos **vencimentos próximos** e toca no aluno certo

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A** para a U3.
>
> O dono pensa pelo nome do aluno, não pela turma — foi assim que ele descreveu o problema
> ("quando o aluno paga e eu estou na rua, eu jogo logo no sistema"). A opção B acrescenta um
> toque e exige lembrar em que turma o aluno está.
>
> A opção C fica melhor na **U4**, quando os vencimentos existirem: a tela inicial passa a
> mostrar quem vence hoje, e o caminho encurta para dois toques. A busca por nome continua
> necessária para quem paga fora da data.

## 4. Rastreabilidade

| História | Passos |
| -------- | ------ |
| US-06 Histórico do aluno | 2, 3, 5, 6 |
| US-11 Taxa de matrícula | 2, 3, 6 |
| **US-14 Lançar pagamento** | 2, 3, 4, 5, 6 |
| US-15 Despesas | 2, 3, 4, 6 |

---

## 5. Fora do escopo desta unidade

| Item | Onde fica |
| ---- | --------- |
| Aviso de vencimento e mensagem ao responsável | U4 |
| Relatórios por turma e por período | U4 |
| Lista de inadimplentes | U4 |

A U3 **registra** o dinheiro. A U4 **cobra e relata**. Misturar as duas concentraria na mesma
unidade a entrada de dados e a interpretação deles.

