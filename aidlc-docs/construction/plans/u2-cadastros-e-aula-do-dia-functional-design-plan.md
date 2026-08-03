# Plano de Functional Design — U2 Cadastros e Aula do Dia

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Unidade**: U2 — Cadastros e Aula do Dia
**Estágio**: CONSTRUCTION — Functional Design
**Criado em**: 2026-07-31T19:04:51Z

**Escopo**: US-04, US-05, US-07, US-08, US-09, US-10, US-12, US-13
**Componentes**: C-05 Students · C-06 Classes · C-07 Enrollments · C-08 Aula do Dia
**Invariantes**: INV-01, INV-02, INV-03

---

## ⚠️ Unidade de maior risco do projeto

Registrado no Units Generation e vale repetir aqui:

- **6 das 12 histórias críticas** do projeto estão nesta unidade
- Ela estabelece **três dos oito invariantes**
- O componente `Enrollment` tem **cinco dependentes**
- **É a primeira unidade a entrar em produção** — a partir daqui, corrigir modelagem exige
  migração de dados reais

Um erro aqui se propaga para a lista de chamada, a cobrança, a inadimplência e os relatórios.
É onde vale gastar atenção.

---

## Como responder

**8 perguntas** sobre regras de negócio. Preencha a letra após cada `[Answer]:` e avise no chat.

As **Questions 3, 4 e 5** são as que mais afetam a modelagem. As demais são detalhes
operacionais que ainda assim precisam de decisão.

---

# Parte A — Regras de negócio da U2

## Question 1 — CPF do responsável

Como tratar o CPF?

A) **Armazenar apenas dígitos, validando o dígito verificador** — recusa CPF inventado

B) **Armazenar apenas dígitos, sem validar o dígito verificador** — aceita qualquer sequência de 11 números

C) **Armazenar como digitado**, com pontos e traço

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Validar o dígito verificador custa uma função pura de vinte linhas e
> evita o erro de digitação silencioso — que só apareceria no dia em que a escola precisasse do
> CPF para algo formal.
>
> A opção C cria um problema de comparação: `123.456.789-01` e `12345678901` seriam CPFs
> diferentes para o sistema, e a busca por irmãos deixaria de funcionar.

---

## Question 2 — Irmãos e responsável repetido

Dois alunos podem ter o mesmo responsável?

A) **Sim, sem tratamento especial** — cada aluno guarda seus próprios dados de responsável, ainda que repetidos

B) **Sim, com o responsável como cadastro próprio**, reaproveitado entre irmãos

C) **Não** — cada aluno tem um responsável exclusivo

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A** para o MVP. É mais simples e resolve o caso real: o dono cadastra dois
> irmãos e digita o mesmo responsável duas vezes.
>
> A opção B é tecnicamente melhor — permitiria agrupar a cobrança da família e atualizar o
> telefone num lugar só — mas acrescenta uma entidade e uma tela ao escopo. Vale se a escola
> tiver muitos irmãos; hoje não sabemos, e essa informação está entre as pendências do cliente.

---

## Question 3 — Alteração de dias no meio do mês ⚠️

Um aluno matriculado só na terça passa a treinar terça e quinta no dia 15. O valor da matrícula
muda de R$ 150 para R$ 250.

A) **O novo valor vale a partir do mês seguinte** — o mês corrente permanece no valor antigo

B) **O novo valor vale imediatamente** — a cobrança do mês corrente já reflete a mudança

C) **O sistema calcula proporcional** — cobra parte no valor antigo, parte no novo

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** É a regra que o dono consegue explicar ao responsável numa conversa de
> WhatsApp: *"muda no mês que vem"*. A opção C é matematicamente justa e operacionalmente
> confusa — gera valores quebrados que o dono terá que justificar aluno por aluno.
>
> **Consequência de modelagem**: a matrícula precisa saber **desde quando** o valor corrente
> vale. Sem isso, alterar o valor reescreveria o passado, e o relatório de um mês fechado
> mudaria depois de fechado.

---

## Question 4 — Histórico de valor da matrícula ⚠️

Decorre diretamente da Question 3.

A) **A matrícula guarda o valor corrente e a data de vigência** — alterações registram um novo período

B) **A matrícula guarda apenas o valor corrente** — o histórico vem dos pagamentos já registrados

C) **A matrícula guarda apenas o valor corrente**, e alterá-lo afeta inclusive meses passados

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** É suficiente e mais simples do que parece: o relatório do mês fechado
> soma **pagamentos**, e o pagamento guarda o valor que foi efetivamente pago. O passado fica
> preservado sem precisar de histórico de vigência.
>
> A opção A é mais completa, porém acrescenta uma entidade para responder a uma pergunta que o
> cliente não fez — quanto essa matrícula custava em março.
>
> ⚠️ **A opção C é a armadilha**: parece a mais simples e faz o relatório de um mês fechado
> mudar quando alguém corrige um valor hoje. Só apareceria quando o cliente questionasse um
> total que já havia conferido.

---

## Question 5 — Conflito de horário ⚠️

Um aluno em duas turmas que funcionam no mesmo dia e horário.

A) **O sistema recusa** — não é possível matricular em duas turmas com horário coincidente

B) **O sistema avisa e permite** — o dono decide

C) **O sistema não verifica** — é responsabilidade de quem cadastra

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** O aviso pega o erro de digitação; a permissão cobre o caso legítimo que
> a gente não previu — treino extra, reposição, turma que funciona em quadra diferente.
>
> A opção A parece correta e cria atrito: o dono sabe algo que o sistema não sabe, e ser
> impedido por uma regra que ele não pode contornar é o tipo de coisa que faz alguém abandonar
> o sistema e voltar para a planilha.

---

## Question 6 — Data de início da matrícula

Quando a matrícula começa a valer para efeito de cobrança?

A) **Na data do cadastro** — a primeira mensalidade vence no mês corrente

B) **Em data informada pelo dono** — pode ser retroativa ou futura

C) **Sempre no primeiro dia do mês seguinte**

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** O dono cadastra no sistema alunos que já treinam há meses — é a migração
> da planilha. Sem data informada, todos apareceriam como matriculados hoje, e o histórico de
> vencimentos nasceria errado.

---

## Question 7 — Encerramento de matrícula

O aluno sai da turma no dia 20.

A) **Encerra na data informada** — não gera vencimento a partir do mês seguinte

B) **Encerra imediatamente** — sempre na data corrente

C) **Encerra ao fim do mês corrente**

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A**, pelo mesmo motivo da Question 6: o dono registra o que já aconteceu,
> nem sempre no dia em que acontece.

---

## Question 8 — Turma sem professor

É possível cadastrar turma antes de existir professor cadastrado?

A) **Sim, o professor é opcional** — pode ser definido depois

B) **Não, o professor é obrigatório** — a turma não existe sem responsável

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** O dono vai cadastrar as turmas antes de cadastrar os professores — é a
> ordem natural de quem está migrando da planilha, e obrigá-lo ao contrário cria uma barreira
> logo na primeira meia hora de uso.
>
> **Consequência**: a lista da aula do dia só existe para turmas com professor. Uma turma sem
> professor simplesmente não aparece para ninguém — o que é correto, e precisa estar claro na
> interface para o dono não achar que é defeito.

---

# Parte B — Plano de execução

## B.1 Preparação

- [ ] Confirmar as decisões das Questions 1 a 8
- [ ] Recarregar as 8 histórias da U2 e seus critérios de aceite
- [ ] Recarregar os invariantes INV-01, INV-02, INV-03 e INV-08
- [ ] Recarregar os contratos estabelecidos pela U1

## B.2 Entidades de domínio

- [ ] Criar `.../u2-cadastros-e-aula-do-dia/functional-design/domain-entities.md`
- [ ] `Student` e dados de `Guardian`, com a regra de menoridade
- [ ] `Class`, `ClassDay` e `ClassPrice` — tabela de preços por quantidade de dias
- [ ] `Enrollment` e `EnrollmentDay` — **o coração do sistema** (INV-01)
- [ ] Registrar `branchId` obrigatório em todas (INV-08)
- [ ] Índices da consulta central: turma + dia + matrícula ativa
- [ ] Restrições que impedem estado inválido no próprio esquema

## B.3 Modelo de lógica de negócio

- [ ] Criar `.../functional-design/business-logic-model.md`
- [ ] Fluxo de cadastro de aluno, com validação condicional de responsável
- [ ] Fluxo de cadastro de turma e definição da tabela de preços
- [ ] Fluxo de matrícula: escolha de dias, valor sugerido, ajuste, vencimento
- [ ] **Derivação da lista da aula do dia** — a consulta mais importante do sistema
- [ ] Fluxo de alteração de dias e de valor
- [ ] Fluxo de encerramento
- [ ] Seção **Propriedades Testáveis** (PBT-01)

## B.4 Regras de negócio

- [ ] Criar `.../functional-design/business-rules.md`
- [ ] Regras de aluno, responsável e menoridade
- [ ] Regras de turma, dias e tabela de preços
- [ ] Regras de matrícula: dias válidos, valor, vencimento, isenção
- [ ] Regras de derivação da lista de chamada
- [ ] Cenários de erro e casos de borda
- [ ] Rastreabilidade para histórias e regras de segurança

## B.5 Componentes de interface

- [ ] Criar `.../functional-design/frontend-components.md`
- [ ] Telas de aluno, turma e matrícula
- [ ] **Tela da lista da aula do dia** — meta de 3 toques (RNF-29)
- [ ] Seleção de dias na matrícula, operável com uma mão
- [ ] Estados vazios e de erro
- [ ] `data-testid` e acessibilidade

## B.6 Validação

- [ ] Verificar cobertura das 8 histórias
- [ ] Verificar que INV-01, INV-02 e INV-03 têm desenho correspondente
- [ ] Verificar que o módulo restrito do professor permanece com projeção mínima
- [ ] Verificar conformidade com as regras de segurança aplicáveis
- [ ] Registrar conclusão em `audit.md` e atualizar `aidlc-state.md`

---
