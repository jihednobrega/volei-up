# Dependências entre Unidades de Trabalho

**Estágio**: INCEPTION — Units Generation, Parte 2
**Gerado em**: 2026-07-31T19:04:51Z

---

## 1. Matriz de dependências

Leitura: a linha **depende de** a coluna.

| ↓ depende de → | U1 | U2 | U3 | U4 |
| -------------- | :-: | :-: | :-: | :-: |
| **U1** Fundação e acesso | — | | | |
| **U2** Cadastros e aula do dia | ● | — | | |
| **U3** Financeiro | ● | ● | — | |
| **U4** Cobrança e relatórios | ● | ● | ● | — |

✅ **Nenhuma dependência circular.** A matriz é estritamente triangular inferior — cada unidade
depende apenas das anteriores.

---

## 2. Origem de cada dependência

| Dependência | Componente ou dado que a origina | Por quê |
| ----------- | -------------------------------- | ------- |
| U2 → U1 | C-03 Acesso | Nenhuma tela de cadastro é alcançável sem autenticação e papéis |
| U2 → U1 | C-04 Auditoria | Criação e alteração de matrícula precisam registrar autor e data (RF-50) |
| U2 → U1 | C-01 Dinheiro | A tabela de preços da turma é valor monetário (INV-04) |
| U2 → U1 | C-02 Calendário | A lista da aula do dia depende do dia da semana no fuso da escola (INV-05) |
| U3 → U2 | C-07 Matrículas | Todo pagamento se refere a uma matrícula — sem ela não há o que cobrar |
| U3 → U2 | C-05 Alunos | O histórico de pagamentos é consultado por aluno (US-06) |
| U3 → U1 | C-01 Dinheiro | Valor do pagamento e da despesa |
| U3 → U1 | C-04 Auditoria | Todo lançamento financeiro registra autor e data (RF-49) |
| U4 → U3 | C-09 Receitas, C-10 Despesas | Sem lançamentos não há receita, despesa nem resultado a apurar |
| U4 → U2 | C-07 Matrículas | Vencimento e valor vêm da matrícula (INV-02, INV-03) |
| U4 → U2 | C-05 Alunos | Destinatário do aviso: responsável ou o próprio aluno (RF-40) |
| U4 → U1 | C-02 Calendário | "Vence hoje" e os limites do período (INV-05) |

---

## 3. Sequência obrigatória de construção

```text
U1 Fundacao e acesso
      |
      |  entrega: autenticacao, papeis, auditoria, nucleo
      v
U2 Cadastros e aula do dia          <-- PRIMEIRA ENTRADA EM PRODUCAO
      |
      |  entrega: alunos, turmas, matriculas, lista da aula
      v
U3 Financeiro                       <-- DATA DE CORTE (INV-07)
      |
      |  entrega: pagamentos, despesas
      v
U4 Cobranca e relatorios            <-- ENTREGA FINAL
```

**A sequência não é preferência de organização, é necessidade técnica.** Cada seta representa
uma dependência real de dados ou de componentes, listada na seção 2. Não há caminho alternativo
nem oportunidade de paralelismo.

---

## 4. Grafo de dependências

```mermaid
flowchart TD
    U1["U1 Fundacao e Acesso<br/>C-01 C-02 C-03 C-04<br/><b>Homologacao</b>"]
    U2["U2 Cadastros e Aula do Dia<br/>C-05 C-06 C-07 C-08<br/><b>Producao</b>"]
    U3["U3 Financeiro<br/>C-09 C-10<br/><b>Data de corte</b>"]
    U4["U4 Cobranca e Relatorios<br/>C-11 C-12<br/><b>Entrega final</b>"]

    U1 -->|"acesso, auditoria,<br/>dinheiro, calendario"| U2
    U2 -->|"matriculas, alunos"| U3
    U1 -->|"auditoria, dinheiro"| U3
    U3 -->|"receitas, despesas"| U4
    U2 -->|"matriculas, alunos"| U4
    U1 -->|"calendario"| U4

    style U1 fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style U2 fill:#FFA726,stroke:#E65100,stroke-width:4px,color:#000
    style U3 fill:#BBDEFB,stroke:#1565C0,stroke-width:3px,color:#000
    style U4 fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000

    linkStyle default stroke:#333,stroke-width:2px
```

### Alternativa em texto

```text
U1 --> U2   acesso, auditoria, dinheiro, calendario
U1 --> U3   auditoria, dinheiro
U1 --> U4   calendario
U2 --> U3   matriculas, alunos
U2 --> U4   matriculas, alunos
U3 --> U4   receitas, despesas

Nenhuma seta aponta para tras. Sem ciclo.
U2 destacada: componente central C-07 Matriculas, com tres dependentes.
```

---

## 5. Pontos de coordenação

### 5.1 Migração de esquema a partir da U2

Consequência da decisão Q5=B. A partir da entrada em produção da U2, o banco contém dados
reais.

| Unidade | Situação do esquema |
| ------- | ------------------- |
| U1 | Livre — pode recriar o banco à vontade |
| U2 | Livre até a implantação; **migração obrigatória** depois |
| U3 | Migração obrigatória. Acrescenta pagamentos, despesas e categorias |
| U4 | Migração obrigatória, se necessária. Predominantemente leitura |

`prisma/migrations/` passa a ser histórico versionado e obrigatório a partir da U2.

### 5.2 Reverificação da allow list (INV-06)

A história US-03 é construída na U1, mas seus critérios de aceite só podem ser **integralmente**
verificados conforme as unidades seguintes acrescentam superfície. O cenário "professor não
acessa área financeira" precisa que a área financeira exista.

| Unidade | Obrigação de reverificação |
| ------- | -------------------------- |
| U2 | Campos novos de aluno (CPF, telefone, nascimento, responsável) permanecem invisíveis ao professor. Turma de outro professor permanece inacessível |
| U3 | Nenhuma tela, ação ou consulta financeira é alcançável pelo professor |
| U4 | Nenhum relatório, vencimento ou dado de cobrança é alcançável pelo professor |

**O teste de autorização do RNF-22 roda ao fim de cada unidade, não apenas na U1.** É a única
forma de garantir que a allow list não erode conforme o sistema cresce.

### 5.3 Registro da data de corte

Quando a U3 entrar em produção, a data deve ser registrada formalmente — em `aidlc-state.md` e
comunicada ao cliente. É a fronteira do INV-07 e tem significado contratual: separa o que o
sistema garante do que permaneceu nas planilhas.

---

## 6. Estratégia de teste por unidade

| Unidade | Foco de teste |
| ------- | ------------- |
| U1 | Propriedade sobre Dinheiro e Calendário; autorização e sessão; integração contínua estabelecida |
| U2 | Propriedade sobre derivação da lista por dia e cálculo de preço; end-to-end de matrícula; autorização reverificada |
| U3 | Propriedade sobre somatórias monetárias; end-to-end de lançamento; autorização reverificada |
| U4 | Propriedade sobre apuração e round-trip da URL de cobrança; end-to-end de relatório; autorização reverificada |

**Build and Test** executa uma única vez, após a U4, verificando a integração entre todas as
unidades — conforme o plano de execução.

---

## 7. Risco de sequência

| Risco | Consequência | Mitigação |
| ----- | ------------ | --------- |
| Erro de modelagem em C-07 (U2) | Propaga para U3 e U4; após produção exige migração de dados reais | Maior investimento de Functional Design na U2; validação com o cliente antes de implantar |
| Atraso na U2 | Empurra todo o cronograma; é a maior unidade | U2 tem folga implícita: entrega valor real ao professor mesmo que relatórios atrasem |
| Informações do cliente ainda pendentes | Bloqueiam a entrada em produção da U2, não a construção | Cobrar as 7 pendências durante U1 e U2 |
| Allow list erodir ao longo das unidades | Vazamento de dado pessoal — risco legal | Teste de autorização obrigatório ao fim de cada unidade (seção 5.2) |
