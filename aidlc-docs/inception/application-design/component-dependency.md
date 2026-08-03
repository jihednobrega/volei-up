# Dependências entre Componentes

**Estágio**: INCEPTION — Application Design
**Gerado em**: 2026-07-31T19:04:51Z

---

## 1. Matriz de dependências

Leitura: a linha **depende de** a coluna.

| ↓ depende de → | C-01 Dinheiro | C-02 Calend. | C-03 Acesso | C-04 Audit. | C-05 Alunos | C-06 Turmas | C-07 Matríc. | C-09 Receitas | C-10 Despesas |
| -------------- | :-----------: | :----------: | :---------: | :---------: | :---------: | :---------: | :----------: | :-----------: | :-----------: |
| **C-01 Dinheiro** | — | | | | | | | | |
| **C-02 Calendário** | | — | | | | | | | |
| **C-03 Acesso** | | | — | ● | | | | | |
| **C-04 Auditoria** | | | | — | | | | | |
| **C-05 Alunos** | | ● | ● | ● | — | | | | |
| **C-06 Turmas** | ● | | ● | ● | | — | | | |
| **C-07 Matrículas** | ● | ● | ● | ● | ● | ● | — | | |
| **C-08 Aula do Dia** | | ● | ● | | | ● | ● | | |
| **C-09 Receitas** | ● | ● | ● | ● | | | ● | — | |
| **C-10 Despesas** | ● | ● | ● | ● | | | | | — |
| **C-11 Cobrança** | ● | ● | ● | | ● | | ● | | |
| **C-12 Relatórios** | ● | ● | ● | | | ● | ● | ● | ● |

**Verificação de ciclos**: ✅ **nenhuma dependência circular.** As dependências fluem em uma
única direção — do núcleo (C-01, C-02, C-03, C-04) para os domínios, e dos domínios básicos
(C-05, C-06) para os compostos (C-07, C-09, C-11, C-12). Nenhum componente de núcleo depende de
componente de domínio.

---

## 2. Grafo de dependências

```mermaid
flowchart TD
    subgraph NUCLEO["NUCLEO"]
        Dinheiro["C-01 Dinheiro<br/>INV-04"]
        Calendario["C-02 Calendario<br/>INV-05"]
        Acesso["C-03 Acesso<br/>INV-06"]
        Auditoria["C-04 Auditoria"]
    end

    subgraph BASE["DOMINIO BASE"]
        Alunos["C-05 Alunos"]
        Turmas["C-06 Turmas"]
    end

    subgraph CENTRAL["DOMINIO CENTRAL"]
        Matriculas["C-07 Matriculas<br/>INV-01 INV-02 INV-03"]
    end

    subgraph DERIVADO["DOMINIO DERIVADO"]
        AulaDoDia["C-08 Aula do Dia"]
        Receitas["C-09 Receitas"]
        Despesas["C-10 Despesas"]
        Cobranca["C-11 Cobranca"]
        Relatorios["C-12 Relatorios<br/>INV-07"]
    end

    Alunos --> Calendario
    Alunos --> Acesso
    Turmas --> Dinheiro
    Turmas --> Acesso

    Matriculas --> Alunos
    Matriculas --> Turmas
    Matriculas --> Dinheiro
    Matriculas --> Calendario

    AulaDoDia --> Matriculas
    AulaDoDia --> Turmas
    AulaDoDia --> Calendario
    AulaDoDia --> Acesso

    Receitas --> Matriculas
    Receitas --> Dinheiro
    Despesas --> Dinheiro
    Cobranca --> Matriculas
    Cobranca --> Alunos
    Cobranca --> Calendario

    Relatorios --> Receitas
    Relatorios --> Despesas
    Relatorios --> Matriculas
    Relatorios --> Dinheiro

    style Dinheiro fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style Calendario fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style Acesso fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style Auditoria fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style Matriculas fill:#FFA726,stroke:#E65100,stroke-width:4px,color:#000
    style AulaDoDia fill:#BBDEFB,stroke:#1565C0,stroke-width:2px,color:#000
    style Receitas fill:#BBDEFB,stroke:#1565C0,stroke-width:2px,color:#000
    style Despesas fill:#BBDEFB,stroke:#1565C0,stroke-width:2px,color:#000
    style Cobranca fill:#BBDEFB,stroke:#1565C0,stroke-width:2px,color:#000
    style Relatorios fill:#BBDEFB,stroke:#1565C0,stroke-width:2px,color:#000
    style NUCLEO fill:#C8E6C9,stroke:#2E7D32,stroke-width:3px,color:#000
    style BASE fill:#FFF59D,stroke:#F57F17,stroke-width:3px,color:#000
    style CENTRAL fill:#FFE0B2,stroke:#E65100,stroke-width:3px,color:#000
    style DERIVADO fill:#E1F5FE,stroke:#0277BD,stroke-width:3px,color:#000

    linkStyle default stroke:#333,stroke-width:2px
```

### Alternativa em texto

```text
NUCLEO (nao depende de nada do dominio)
  C-01 Dinheiro ....... INV-04
  C-02 Calendario ..... INV-05
  C-03 Acesso ......... INV-06
  C-04 Auditoria

DOMINIO BASE
  C-05 Alunos ......... depende de: Calendario, Acesso, Auditoria
  C-06 Turmas ......... depende de: Dinheiro, Acesso, Auditoria

DOMINIO CENTRAL
  C-07 Matriculas ..... depende de: Alunos, Turmas, Dinheiro, Calendario,
                        Acesso, Auditoria       INV-01 INV-02 INV-03

DOMINIO DERIVADO
  C-08 Aula do Dia .... depende de: Matriculas, Turmas, Calendario, Acesso
  C-09 Receitas ....... depende de: Matriculas, Dinheiro, Calendario, Acesso, Auditoria
  C-10 Despesas ....... depende de: Dinheiro, Calendario, Acesso, Auditoria
  C-11 Cobranca ....... depende de: Matriculas, Alunos, Dinheiro, Calendario, Acesso
  C-12 Relatorios ..... depende de: Receitas, Despesas, Matriculas, Turmas,
                        Dinheiro, Calendario, Acesso       INV-07

Sentido do fluxo: NUCLEO -> BASE -> CENTRAL -> DERIVADO
Nenhuma seta aponta para tras. Nenhum ciclo.
```

---

## 2.1 Revisão de 31/07/2026 — C-13 Unidades

O componente **C-13 Unidades** foi acrescentado ao núcleo. Consequências no grafo:

- **Todos** os componentes de domínio (C-05 a C-12) passam a depender de C-13
- C-13 depende apenas de C-03 Acesso e C-04 Auditoria
- Nenhum ciclo é introduzido: C-13 entra acima da camada de domínio base

```text
NUCLEO       C-01 Dinheiro · C-02 Calendario · C-03 Acesso · C-04 Auditoria
                                    |
                            C-13 Unidades          <-- novo, INV-08
                                    |
DOMINIO BASE     C-05 Alunos · C-06 Turmas
                                    |
DOMINIO CENTRAL           C-07 Matriculas
                                    |
DOMINIO DERIVADO   C-08 · C-09 · C-10 · C-11 · C-12
```

O escopo de unidade flui pelas guardas de acesso, não como dependência direta de cada
consulta — o que evita que C-13 apareça como dependência de código em doze lugares.

---

## 3. C-07 Matrículas como ponto central

Cinco dos nove componentes de domínio dependem de Matrículas. Isso é consequência direta dos
invariantes: a matrícula carrega os dias (INV-01), o valor (INV-02) e o vencimento (INV-03).

| Quem depende | Para quê |
| ------------ | -------- |
| C-08 Aula do Dia | Derivar quem treina em cada dia |
| C-09 Receitas | Saber a qual matrícula o pagamento se refere |
| C-11 Cobrança | Saber quem vence hoje e quanto |
| C-12 Relatórios | Apurar receita por turma e inadimplência |

**Consequência de planejamento**: Matrículas precisa estar correta e estável antes das unidades
U3 e U4. É o que justifica a sequência obrigatória U1 → U2 → U3 → U4 do plano de execução.

**Consequência de risco**: um erro de modelagem em C-07 se propaga para quatro componentes.
É onde o esforço de design e teste deve se concentrar.

---

## 4. Padrões de comunicação

| Origem | Destino | Padrão |
| ------ | ------- | ------ |
| Apresentação → Orquestração | Server Action | Chamada direta, entrada como `FormData` |
| Orquestração → Domínio | Função pura | Chamada síncrona, sem I/O |
| Orquestração → Dados | Repositório | Chamada assíncrona, retorna entidade |
| Dados → Banco | Prisma | Única fronteira; consulta parametrizada |
| Domínio → qualquer | — | **Nenhuma.** O domínio não chama ninguém, apenas recebe e devolve |

A última linha é a mais importante da tabela: a camada de domínio ser folha do grafo é o que a
torna testável isoladamente, e é o que sustenta a decisão Q2=B.

---

## 5. Fluxo de dados dos três caminhos críticos

### 5.1 Matrícula (US-09)

```text
Formulario --> matricular() --> matriculaSchema (validacao)
                     |
                     +--> turmas.porId() ------------------> [BANCO]
                     |
                     +--> dominio.diasPertencemATurma()  puro
                     +--> dominio.valorSugerido()        puro
                     |
                     +--> matriculas.criar() -------------> [BANCO] transacao
                     +--> auditoria.registrarAlteracao() -> [BANCO]
```

### 5.2 Lista da aula do dia (US-13)

```text
Pagina --> requireProfessor()
             |
             +--> calendario.diaDaSemanaDe(agora)   puro, fuso da escola
             |
             +--> professor.alunosDaAula(profId, turmaId, dia) --> [BANCO]
                        projecao fixa: { id, nome }
             |
             +--> renderiza
```

Note a ausência de qualquer etapa de filtragem ou mapeamento após a consulta. O dado protegido
nunca sai do banco.

### 5.3 Lançamento de pagamento (US-14)

```text
Tela inicial --> lancarPagamento() --> pagamentoSchema (validacao)
                        |
                        +--> matriculas.porId() ----------> [BANCO]
                        |
                        +--> dinheiro.paraCentavos()   puro
                        +--> calendario.mesDeReferencia()  puro
                        |
                        +--> pagamentos.registrar() ------> [BANCO]
                        +--> auditoria.registrarAlteracao() -> [BANCO]
                        +--> revalida tela inicial
```

---

## 6. Verificação de fronteiras

| Verificação | Situação |
| ----------- | -------- |
| Somente `lib/db/**` importa o cliente Prisma | ✅ Nenhum componente de domínio ou apresentação acessa o banco |
| Camada de domínio sem I/O | ✅ Os 31 métodos puros não recebem nem retornam promessas |
| Camada de domínio sem leitura de relógio | ✅ Data de referência é sempre parâmetro |
| Aritmética monetária apenas em C-01 | ✅ Consultas de relatório agrupam mas não somam |
| Consultas acessíveis ao professor isoladas | ✅ Conjunto fechado em `lib/db/professor/` |
| Ausência de ciclos | ✅ Grafo estritamente direcionado |
