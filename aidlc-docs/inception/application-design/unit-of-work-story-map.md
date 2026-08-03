# Mapa de Histórias por Unidade

**Estágio**: INCEPTION — Units Generation, Parte 2
**Gerado em**: 2026-07-31T19:04:51Z

---

## 1. Alocação das histórias

### U1 — Fundação e Acesso

| História | Título | Criticidade | Requisitos |
| -------- | ------ | :---------: | ---------- |
| US-01 | Entrar no sistema | 🔴 | RF-01, RF-06, RF-07 |
| US-02 | Gerenciar os usuários professores | ⚪ | RF-02, RF-03 |
| US-03 | Restringir o acesso do professor | 🔴 | RF-04, RF-05 |
| US-19 | Ver a tela inicial do meu perfil *(versão mínima)* | ⚪ | RF-48 (parcial) |
| US-20 | Rastrear quem fez cada lançamento | ⚪ | RF-49, RF-50, RF-51 |
| US-21 | Gerenciar unidades *(acrescentado 31/07)* | 🔴 | RF-52 a RF-58 |

**6 histórias · 3 críticas** *(revisado em 31/07/2026: era 5 e 2)*

---

### U2 — Cadastros e Aula do Dia

| História | Título | Criticidade | Requisitos |
| -------- | ------ | :---------: | ---------- |
| US-04 | Cadastrar e manter alunos | 🔴 | RF-08, RF-09, RF-10, RF-13 |
| US-05 | Inativar aluno preservando o histórico | ⚪ | RF-11, RF-12 |
| US-07 | Cadastrar e manter turmas | 🔴 | RF-15, RF-16, RF-18, RF-19 |
| US-08 | Definir a tabela de preços da turma | 🔴 | RF-17 |
| US-09 | Matricular aluno escolhendo os dias | 🔴 | RF-20, RF-21, RF-22, RF-25 |
| US-10 | Ajustar o valor da matrícula | 🔴 | RF-23, RF-24 |
| US-12 | Encerrar uma matrícula | ⚪ | RF-27 |
| US-13 | Consultar a lista da aula do dia | 🔴 | RF-28, RF-29, RF-30 |

**8 histórias · 6 críticas** · *US-19 evolui: turmas do dia para o professor*

---

### U3 — Financeiro

| História | Título | Criticidade | Requisitos |
| -------- | ------ | :---------: | ---------- |
| US-06 | Consultar o histórico de um aluno | ⚪ | RF-14 |
| US-11 | Registrar a taxa de matrícula | ⚪ | RF-26 |
| US-14 | Lançar pagamento pelo celular | 🔴 | RF-31, RF-32, RF-33, RF-34, RF-35 |
| US-15 | Registrar despesas | ⚪ | RF-36, RF-37, RF-38 |

**4 histórias · 1 crítica** · *US-19 evolui: atalho de lançamento de pagamento*

> **Nota de alocação**: US-06 e US-11 aparentam pertencer aos cadastros, mas seus critérios de
> aceite são inteiramente financeiros — histórico de pagamentos e taxa de entrada. Alocá-las na
> U2 criaria histórias impossíveis de concluir, já que dependeriam de pagamentos que ainda não
> existiriam.

---

### U4 — Cobrança e Relatórios

| História | Título | Criticidade | Requisitos |
| -------- | ------ | :---------: | ---------- |
| US-16 | Avisar os vencimentos do dia | 🔴 | RF-39, RF-40, RF-41 |
| US-17 | Acompanhar receita por turma e resultado | 🔴 | RF-42, RF-43, RF-44, RF-45, RF-47 |
| US-18 | Acompanhar a inadimplência | 🔴 | RF-46 |

**3 histórias · 3 críticas** · *US-19 concluída: vencimentos do dia na tela inicial*

---

## 2. Verificação de alocação

| Unidade | Histórias |
| ------- | --------- |
| U1 | US-01, US-02, US-03, US-19, US-20, **US-21** |
| U2 | US-04, US-05, US-07, US-08, US-09, US-10, US-12, US-13 |
| U3 | US-06, US-11, US-14, US-15 |
| U4 | US-16, US-17, US-18 |

✅ **21 de 21 histórias alocadas.** Nenhuma órfã, nenhuma duplicada. *(Revisado em 31/07/2026
com a inclusão de US-21 na U1.)*

**US-19** é a única história que atravessa unidades, por decisão explícita (Q6=A). Sua
alocação principal é a U1; o enriquecimento em U2, U3 e U4 está registrado acima e não conta
como duplicidade.

---

## 3. Cobertura de requisitos funcionais

| Unidade | Requisitos cobertos | Quantidade |
| ------- | ------------------- | ---------: |
| U1 | RF-01 a RF-07, RF-48 *(parcial)*, RF-49 a RF-51 | 10 |
| U2 | RF-08 a RF-13, RF-15 a RF-25, RF-27 a RF-30 | 21 |
| U3 | RF-14, RF-26, RF-31 a RF-38 | 10 |
| U4 | RF-39 a RF-47, RF-48 *(conclusão)* | 10 |

✅ **RF-01 a RF-51 — cobertura completa.** Nenhum requisito sem unidade responsável.

---

## 4. Distribuição de criticidade

```text
U1  ##....                2 criticas de  5 historias
U2  ############          6 criticas de  8 historias   <-- concentracao
U3  ##                    1 critica  de  4 historias
U4  ######                3 criticas de  3 historias   <-- todas criticas
```

| Unidade | Críticas | Total | Proporção |
| ------- | -------: | ----: | --------: |
| U1 | 2 | 5 | 40% |
| U2 | **6** | 8 | 75% |
| U3 | 1 | 4 | 25% |
| U4 | 3 | 3 | **100%** |

**Duas leituras importantes**

**U2 concentra metade das histórias críticas do projeto.** É consequência direta de conter o
componente C-07 Matrículas e três dos sete invariantes. É a unidade que merece maior
investimento de design e de teste.

**U4 tem 100% de histórias críticas, mas risco moderado.** Todas as três são críticas porque
tratam de dinheiro e de comunicação com o cliente final — porém são construídas sobre uma base
já pronta e validada. O risco está na correção do cálculo, não na estrutura.

---

## 5. Invariantes por unidade

| Invariante | Unidade que estabelece | Unidades que consomem |
| ---------- | ---------------------- | --------------------- |
| INV-04 Dinheiro em centavos | U1 | U2, U3, U4 |
| INV-05 Fuso America/Sao_Paulo | U1 | U2, U4 |
| INV-06 Allow list do professor | U1 *(estrutura)* | U2, U3, U4 *(reverificação obrigatória)* |
| INV-01 Matrícula é aluno × turma × dias | U2 | U4 |
| INV-02 Valor pertence à matrícula | U2 | U3, U4 |
| INV-03 Vencimento pertence à matrícula | U2 | U4 |
| INV-07 Data de corte | U3 | U4 |
| INV-08 Escopo por unidade | **U1** | U2, U3, U4 *(aplicação obrigatória em toda consulta)* |

✅ Todos os 8 invariantes têm unidade responsável por sua implementação.

---

## 6. Validação do fatiamento

| Critério | Resultado |
| -------- | --------- |
| Toda história alocada | ✅ 20 de 20 |
| Nenhuma história duplicada | ✅ US-19 atravessa por decisão explícita, não por acidente |
| Todo requisito funcional coberto | ✅ RF-01 a RF-51 |
| Todo invariante com unidade responsável | ✅ 7 de 7 |
| Cada unidade entrega valor verificável isoladamente | ⚠️ **U1 não** — ver observação abaixo |
| Sequência respeita as dependências de componentes | ✅ Matriz triangular, sem ciclo |
| Nenhuma unidade concentra risco desproporcional | ⚠️ **U2 concentra** — aceito e justificado |

### Observação sobre a U1

A U1 é a única unidade sem valor de negócio isolado — é uma tela de entrada sem nada atrás dela.
Isso é intencional e foi a razão da decisão Q5=B, que a mantém em homologação em vez de
produção.

A alternativa seria diluir a fundação dentro da U2, mas isso produziria uma primeira unidade
grande demais e sem marco de verificação intermediário. Manter a U1 separada dá um ponto de
controle na semana 2, quando ainda é barato corrigir a base.

### Observação sobre a U2

A concentração de risco na U2 é **aceita conscientemente**. Dividi-la produziria uma unidade
sem valor demonstrável isolado — por exemplo, "alunos e turmas sem matrícula" não resolve
problema nenhum do cliente —, o que contrariaria a decisão Q1=A de agrupar por capacidade de
negócio.

A mitigação não é fatiar, é investir: maior atenção no Functional Design da U2 e validação com
o cliente antes da implantação.
