# Unidades de Trabalho

**Estágio**: INCEPTION — Units Generation, Parte 2
**Gerado em**: 2026-07-31T19:04:51Z

**Decisões aplicadas**: Q1=A (agrupamento por capacidade de negócio) · Q2=A (aplicação única
com módulos lógicos) · Q3=A (4 unidades) · Q4=A (estritamente sequencial) · Q5=B (produção a
partir da U2) · Q6=A (tela inicial evolui; auditoria completa na U1)

---

## 1. Estratégia de organização do código

**Modelo**: aplicação Next.js única, implantada de uma vez. As unidades são **fases de
construção**, não artefatos separados — não há pacotes independentes, versionamento cruzado
nem implantação separada.

A estrutura de diretórios é a definida no Technical Environment e não muda entre unidades.
Cada unidade **acrescenta** arquivos às pastas já existentes:

```text
src/
├── app/(app)/          telas             cada unidade acrescenta rotas
├── lib/dominio/        funcoes puras     cada unidade acrescenta modulos
├── lib/db/             consultas         cada unidade acrescenta repositorios
├── lib/db/professor/   consultas restritas ao papel PROFESSOR
├── lib/actions/        server actions
├── lib/schemas/        validacao Zod
└── components/         interface
prisma/schema.prisma    esquema           cada unidade acrescenta modelos
```

**Consequência da Q5=B**: a partir da U2 existem dados reais em produção. Da U3 em diante, toda
alteração de esquema é **migração**, não recriação. O `prisma/migrations/` passa a ser
histórico obrigatório e versionado.

---

## 2. U1 — Fundação e Acesso

| | |
| --- | --- |
| **Objetivo** | Estabelecer a base técnica e o controle de acesso sobre o qual tudo será construído |
| **Marco comercial** | Marco 1 — semana 2 |
| **Produção** | ❌ Não. Apenas homologação — a unidade não tem uso isolado |
| **Histórias** | US-01, US-02, US-03, US-19 (versão mínima), US-20 |
| **Histórias críticas** | US-01, US-03 |
| **Componentes construídos** | C-01 Dinheiro · C-02 Calendário · C-03 Acesso · C-04 Auditoria · **C-13 Unidades** |
| **Invariantes estabelecidos** | INV-04, INV-05, INV-06 (estrutura), **INV-08** |
| **Histórias** *(revisado 31/07)* | US-01, US-02, US-03, **US-21**, US-19 (mínima), US-20 |

### Escopo

- Projeto Next.js configurado, com lint, tipos, testes e integração contínua
- Esquema inicial de banco: usuários, papéis e registros de auditoria
- Autenticação com e-mail e senha, sessão e encerramento
- Proteção contra tentativas repetidas de entrada
- Guardas de papel: `requireDono`, `requireProfessor`, `requireUsuario`
- Módulo restrito `lib/db/professor/`, com sua regra de projeção mínima estabelecida
- Gestão de usuários professores pelo dono
- Auditoria **completa**, incluindo o registro de alterações que as unidades seguintes usarão
- Módulos de núcleo Dinheiro e Calendário, com seus testes de propriedade
- Tela inicial mínima, com navegação por perfil

### Por que Unidades entra na U1 *(revisão de 31/07/2026)*

Não é opção de planejamento, é necessidade técnica. Todas as demais entidades referenciam a
unidade. Como a **U2 entra em produção** (decisão Q5=B), adiar Unidades significaria a U2 subir
com dados sem vínculo de unidade — e a U3 teria que migrar dados reais de matrícula e
financeiro para preenchê-lo retroativamente.

**Construir na U1 custa uma coluna. Construir na U3 custa uma migração de dados de produção.**

Impacto no tamanho da U1: passa de 5 para 6 histórias, e de 2 para 3 críticas. Estimativa
adicional de 6 a 10 dias distribuída entre U1 (cadastro e vínculo) e as demais unidades
(aplicação do escopo em cada consulta).

### Por que Dinheiro e Calendário entram na U1

Nenhuma tela da U1 os usa. Entram assim mesmo porque a U2 os consome imediatamente — a tabela
de preços da turma e o dia da semana da aula — e porque são funções puras baratas de construir
e testar isoladamente. Deixá-los para a U2 concentraria trabalho e risco na unidade que já é a
maior.

### Por que auditoria entra completa

Se lançamentos da U3 forem gravados sem autor e data, o dado está perdido para sempre —
auditoria não se aplica retroativamente. Construí-la depois violaria o SECURITY-13 sobre todo o
histórico anterior.

### Critério de conclusão

- [ ] O dono entra no sistema, cadastra um professor e o desativa
- [ ] O professor entra e alcança apenas o que lhe é permitido
- [ ] Tentativas repetidas de entrada são bloqueadas
- [ ] Entrada, falha e acesso negado aparecem no registro de auditoria
- [ ] Testes de propriedade de Dinheiro e Calendário passando
- [ ] Integração contínua verde: lint, tipos e testes

---

## 3. U2 — Cadastros e Aula do Dia

| | |
| --- | --- |
| **Objetivo** | Entregar o núcleo do domínio e resolver integralmente a dor do professor |
| **Marco comercial** | Marco 2 — semana 4 |
| **Produção** | ✅ **Sim.** Primeira entrada em produção |
| **Histórias** | US-04, US-05, US-07, US-08, US-09, US-10, US-12, US-13 |
| **Histórias críticas** | US-04, US-07, US-08, US-09, US-10, US-13 — **6 das 12 do projeto** |
| **Componentes construídos** | C-05 Alunos · C-06 Turmas · C-07 Matrículas · C-08 Aula do Dia |
| **Invariantes estabelecidos** | INV-01, INV-02, INV-03 |

### Escopo

- Cadastro de alunos, com responsável obrigatório para menores de 18 anos
- Inativação de aluno preservando histórico
- Cadastro de turmas, com dias de funcionamento e professor responsável
- Tabela de preços por quantidade de dias contratados
- Matrícula com escolha de subconjunto dos dias, valor próprio e vencimento próprio
- Ajuste do valor da matrícula para desconto e bolsa integral
- Encerramento de matrícula
- Lista da aula do dia, acessível ao professor
- Tela inicial enriquecida: turmas do dia para o professor

### ⚠️ Unidade de maior risco

U2 concentra **metade das histórias críticas do projeto** e estabelece os três invariantes dos
quais dependem a cobrança, a inadimplência e os relatórios. O componente C-07 Matrículas, aqui
construído, tem cinco dependentes.

Um erro de modelagem nesta unidade se propaga para U3 e U4 — e, a partir da entrada em
produção, corrigi-lo exige migração de dados reais.

**Implicação prática**: o Functional Design da U2 merece o maior investimento de atenção de
todo o projeto.

### Critério de conclusão

- [ ] Cadastro de aluno menor exige responsável com CPF; maior de 18 não solicita
- [ ] Turma com três ou mais dias funciona, com tabela de preços correspondente
- [ ] Aluno matriculado só na terça **não** aparece na lista de quinta
- [ ] Aluno com desconto mantém valor próprio, sem alterar o preço da turma
- [ ] Matrícula com valor zero é reconhecida como isenta
- [ ] Professor alcança a lista da sua turma em três toques, vendo apenas nomes
- [ ] Professor não alcança turma de outro professor, nem informando o identificador diretamente
- [ ] Teste de autorização passando sobre os campos novos introduzidos nesta unidade

---

## 4. U3 — Financeiro

| | |
| --- | --- |
| **Objetivo** | Registrar o dinheiro que entra e o que sai |
| **Marco comercial** | Marco 3 — semana 6 |
| **Produção** | ✅ Sim. **Define a data de corte do INV-07** |
| **Histórias** | US-06, US-11, US-14, US-15 |
| **Histórias críticas** | US-14 |
| **Componentes construídos** | C-09 Receitas · C-10 Despesas |
| **Invariantes estabelecidos** | INV-07 |

### Escopo

- Lançamento de pagamento com matrícula, valor, data, forma e mês de referência
- Fluxo de lançamento rápido, em no máximo três toques a partir da tela inicial
- Registro da taxa de matrícula, distinta das mensalidades
- Situação de pagamento por matrícula e mês de referência
- Histórico de pagamentos por aluno, incluindo matrículas encerradas
- Despesas com descrição, valor, data e categoria
- Categorias de despesa: lista inicial e criação de novas
- Tela inicial enriquecida: atalho de lançamento de pagamento

### Marco da data de corte

**A entrada em produção da U3 é a data de corte do sistema** (INV-07). Antes dela não existe
lançamento financeiro; a partir dela o sistema é a fonte de verdade.

Essa data deve ser **registrada formalmente** quando ocorrer — ela é a fronteira contratual
entre o que o sistema garante e o que permaneceu nas planilhas.

### Critério de conclusão

- [ ] Pagamento lançado em três toques a partir da tela inicial, no celular
- [ ] Pagamento vinculado à matrícula correta quando o aluno tem duas
- [ ] Mês de referência registrado e situação da matrícula refletida
- [ ] Taxa de matrícula aparece separada das mensalidades
- [ ] Despesas lançadas com categoria, incluindo categoria criada pelo dono
- [ ] Somatórias exatas, sem desvio de centavos, verificadas por teste de propriedade
- [ ] Professor não alcança nenhuma tela ou operação financeira

---

## 5. U4 — Cobrança e Relatórios

| | |
| --- | --- |
| **Objetivo** | Transformar os dados registrados em decisão de gestão |
| **Marco comercial** | Marco 4 — semana 8 |
| **Produção** | ✅ Sim. Entrega final |
| **Histórias** | US-16, US-17, US-18 |
| **Histórias críticas** | US-16, US-17, US-18 — **todas** |
| **Componentes construídos** | C-11 Cobrança · C-12 Relatórios |

### Escopo

- Relação de vencimentos do dia na tela inicial
- Aviso de cobrança por link `wa.me`, com mensagem pré-preenchida
- Destinatário correto: responsável para menor, o próprio aluno para maior de 18
- Exclusão de matrículas isentas da cobrança
- Receita por turma no período
- Resultado do período: receita menos despesas
- Três recortes: mês fechado, intervalo personalizado e comparação entre meses
- Contagem de alunos isentos
- Situação de inadimplência por matrícula e mês
- Tela inicial completa

### Critério de conclusão

- [ ] Vencimentos do dia corretos, no fuso da escola
- [ ] Link de WhatsApp abre com mensagem pronta e destinatário certo
- [ ] Isentos não aparecem em vencimentos nem em inadimplência
- [ ] Receita por turma reflete valores efetivamente recebidos, não preço de tabela
- [ ] Resultado do período confere com a soma manual dos lançamentos
- [ ] Comparação entre meses funcionando
- [ ] O dono responde "quanto a turma X gerou este mês?" em menos de um minuto

---

## 6. Alinhamento com os marcos comerciais

| Unidade | Marco | Semana | Parcela | Produção |
| ------- | ----- | ------ | ------- | -------- |
| U1 | 1 | 2 | R$ 5.400 (sinal, na assinatura) | Homologação |
| U2 | 2 | 4 | R$ 4.200 | ✅ Primeira entrada |
| U3 | 3 | 6 | R$ 4.200 | ✅ Data de corte |
| U4 | 4 | 8 | R$ 4.200 | ✅ Entrega final |

O cronograma técnico e o cronograma de pagamento são **o mesmo cronograma**. Não há duas
programações a reconciliar, e cada parcela corresponde a algo que o cliente vê funcionando.

---

## 7. Distribuição de esforço e risco

| Unidade | Histórias | Críticas | Componentes | Invariantes | Risco |
| ------- | --------: | -------: | ----------: | ----------: | ----- |
| U1 | 5 | 2 | 4 | 3 (estrutura) | 🟡 Médio — fundação, erros aqui se propagam |
| U2 | 8 | **6** | 4 | 3 | 🔴 **Alto** — maior unidade, componente central |
| U3 | 4 | 1 | 2 | 1 | 🟡 Médio — cálculo monetário |
| U4 | 3 | 3 | 2 | — | 🟡 Médio — todas críticas, mas sobre base pronta |

**Observação sobre o balanceamento**: U2 é visivelmente maior que as demais. Isso não é defeito
do fatiamento — é onde o domínio do problema realmente concentra complexidade. Dividi-la
produziria uma unidade sem valor demonstrável isolado, contrariando a decisão Q1=A.
