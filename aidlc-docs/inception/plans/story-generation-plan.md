# Plano de Geração de User Stories

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Estágio**: INCEPTION — User Stories, Parte 1 (Planejamento)
**Criado em**: 2026-07-31T19:04:51Z
**Base**: `aidlc-docs/inception/requirements/requirements.md` (51 RF, 26 RNF, 7 invariantes)

---

## Como responder

Este plano contém **7 perguntas** que definem como as histórias serão escritas. Preencha a
letra após cada tag `[Answer]:` **neste arquivo** e avise no chat quando terminar.

Todas as perguntas são sobre *metodologia* — formato, granularidade e organização das
histórias. Não são sobre o que o sistema faz, que já está definido nos requisitos.

---

# Parte A — Perguntas de metodologia

## Question 1 — Abordagem de fatiamento

Como as histórias devem ser organizadas?

A) **Por funcionalidade** — agrupadas por capacidade do sistema (Alunos, Turmas, Matrícula, Financeiro, Relatórios), espelhando a estrutura dos requisitos

B) **Por jornada do usuário** — agrupadas pelos fluxos reais de trabalho ("matricular um aluno novo", "conferir a turma antes da aula", "receber pagamento na rua", "fechar o mês")

C) **Por persona** — agrupadas por quem usa: primeiro tudo do dono, depois tudo do professor

D) **Por épico** — hierarquia de épicos com sub-histórias abaixo de cada um

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Mapeia 1:1 com os requisitos, o que dá rastreabilidade limpa (cada
> história aponta para seus RF) e facilita o fatiamento em unidades de trabalho na etapa
> seguinte. As histórias continuarão marcadas por persona.
>
> **Alternativa forte: B.** Jornadas são mais legíveis para o cliente final validar, porque
> descrevem o dia dele. O custo é rastreabilidade mais difusa: um mesmo requisito aparece em
> várias jornadas. Se o objetivo principal for a validação pelo dono da escola, B é melhor.

---

## Question 2 — Granularidade

Qual o tamanho ideal de cada história?

A) **Fina** — uma história por operação ("cadastrar aluno", "editar aluno", "inativar aluno"). Muitas histórias, cada uma pequena e diretamente testável

B) **Média** — uma história por capacidade completa ("gerenciar alunos", cobrindo cadastro, edição e inativação num só item, com critérios de aceite para cada caso)

C) **Grossa** — uma história por área funcional ("controle financeiro" como uma única história)

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** A granularidade fina geraria cerca de 50 histórias para 51 requisitos,
> virando uma segunda cópia do documento de requisitos sem agregar valor. A grossa viola o
> "Small" do INVEST e não é estimável. A média deve produzir de 15 a 20 histórias — legível
> pelo cliente e ainda fatiável em unidades de trabalho.

---

## Question 3 — Formato dos critérios de aceite

Como escrever os critérios de aceite?

A) **Gherkin (Dado / Quando / Então)** — formato estruturado, converte quase diretamente em teste automatizado

B) **Lista de verificação** — bullets objetivos do que precisa ser verdade para a história estar pronta

C) **Híbrido** — Gherkin nos fluxos com regra de negócio, lista de verificação nos casos simples de CRUD

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> **Recomendação: C.** Gherkin agrega muito onde há regra condicional — validação de menor de
> idade, cálculo de preço por quantidade de dias, filtro da lista por dia, isenção. Em
> "cadastrar despesa" ele vira burocracia. O híbrido evita os dois extremos, mas exige a
> regra de decisão definida na Question 4.

---

## Question 4 — Regra de decisão do híbrido

*Responda apenas se escolheu C na Question 3. Se escolheu A ou B, responda `N/A`.*

Qual critério define quando usar Gherkin?

A) Usar Gherkin sempre que a história envolver uma regra de negócio condicional, cálculo monetário ou restrição de acesso. Lista de verificação nos demais casos

B) Usar Gherkin nas histórias que serão cobertas por teste end-to-end (RNF-23). Lista de verificação nas demais

C) Usar Gherkin em toda história marcada como crítica, definida na Question 6

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** É o critério mais objetivo dos três: dá para aplicar história por
> história sem depender de decisão posterior.

---

## Question 5 — Personas

Quais personas devem ser documentadas?

A) Apenas as duas que usam o sistema: dono e professor

B) As duas que usam, mais o responsável/aluno como persona afetada — não acessa o sistema, mas recebe a cobrança e tem seus dados armazenados

C) Dono, professor, responsável e aluno como personas separadas

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** O responsável não é usuário, mas é quem recebe a mensagem de cobrança e
> de quem se guarda CPF. Documentá-lo mantém visível o motivo das restrições de privacidade
> ao longo de todo o projeto. A opção C separa aluno de responsável sem ganho prático: no MVP
> eles têm o mesmo papel.

---

## Question 6 — Priorização

As histórias devem indicar prioridade?

A) Sim — MoSCoW (Must / Should / Could / Won't)

B) Sim — apenas marcação binária de crítica ou não crítica

C) Não — todas as histórias do MVP são obrigatórias por definição, já que o escopo foi fechado em contrato

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** A opção C é tecnicamente verdadeira — tudo o que está no MVP foi
> contratado — mas a marcação de criticidade tem uso concreto: define onde concentrar teste
> end-to-end e o que precisa estar impecável na homologação com o cliente. MoSCoW seria
> ferramenta de negociação de escopo, que já não é o caso aqui.

---

## Question 7 — Rastreabilidade

Como ligar histórias e requisitos?

A) Cada história lista os IDs de requisito que atende (ex.: "Atende: RF-20, RF-21, RF-22")

B) Uma matriz de rastreabilidade separada, em arquivo próprio

C) Ambos — IDs na história e matriz consolidada

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Mantém a informação onde ela é lida. Uma matriz separada tende a
> desatualizar. Se depois for necessária a visão consolidada, ela pode ser derivada das
> histórias.

---

# Parte B — Plano de execução

> Checklist executado na Parte 2, após a aprovação deste plano.
> Cada item é marcado `[x]` no momento em que for concluído.

## B.1 Preparação

- [x] Carregar `requirements.md` e extrair os 51 requisitos funcionais
- [x] Carregar os 7 invariantes de domínio (seção 4 dos requisitos)
- [x] Carregar as restrições de acesso do papel `PROFESSOR` (RF-04, RF-05, INV-06)
- [x] Confirmar a abordagem de fatiamento aprovada na Question 1 — **A, por funcionalidade**
- [x] Confirmar granularidade, formato de critérios e regra do híbrido — **B / C / A**

## B.2 Personas

- [x] Criar `aidlc-docs/inception/user-stories/personas.md`
- [x] Documentar a persona do **dono** (P-01): contexto, objetivos, frustrações, perfil técnico baixo, celular como dispositivo principal, uso em sessões curtas e interrompidas
- [x] Documentar a persona do **professor** (P-02): objetivo único, allow list de dois campos e a citação literal do cliente que a justifica
- [x] Documentar a persona afetada **responsável/aluno** (P-03), conforme Question 5 = B
- [x] Registrar, em cada persona, o critério de sucesso pelo qual ela julga o sistema
- [x] Incluir mapa de personas × histórias

## B.3 Histórias

- [x] Criar `aidlc-docs/inception/user-stories/stories.md`
- [x] Escrever as histórias na abordagem aprovada — **20 histórias em 11 grupos funcionais**
- [x] Garantir cobertura dos 51 requisitos funcionais, sem lacuna
- [x] Escrever critérios de aceite para **cada** história, no formato aprovado
- [x] Aplicar a marcação de prioridade conforme a Question 6 — **12 críticas, 8 não críticas**
- [x] Registrar em cada história os IDs de requisito atendidos, conforme a Question 7
- [x] Mapear cada história à persona correspondente

## B.4 Validação INVEST

- [x] **Independent** — sem dependência circular. Dependências legítimas de sequência registradas: US-07 e US-08 precedem US-09; US-09 precede US-13, US-14, US-16 e US-18
- [x] **Negotiable** — nenhuma história menciona tabela, endpoint ou componente técnico
- [x] **Valuable** — cada história entrega valor perceptível a uma persona identificada
- [x] **Estimable** — escopo delimitado pelos requisitos referenciados
- [x] **Small** — nenhuma história abrange mais de 5 requisitos funcionais
- [x] **Testable** — todo critério é verificável por cenário Gherkin ou item de verificação

## B.5 Verificação de cobertura e conformidade

- [x] Verificar que todo RF de 01 a 51 está referenciado por ao menos uma história — **cobertura completa, sem órfão e sem duplicidade**
- [x] Verificar que os 7 invariantes aparecem como critério de aceite em alguma história
- [x] Verificar que a allow list do professor (INV-06) aparece explicitamente como critério de aceite — **US-03, com cenário de verificação na resposta do servidor**
- [x] Verificar conformidade com a extensão de Segurança nas histórias de autenticação e acesso — **US-01 (SECURITY-12), US-03 (SECURITY-08), US-20 (SECURITY-13, SECURITY-14)**
- [x] Registrar histórias sem propriedade testável por PBT como "sem propriedade identificada" — **US-02, US-06, US-11, US-12, US-15, US-19, US-20**

## B.6 Encerramento

- [x] Atualizar `aidlc-docs/aidlc-state.md`
- [x] Registrar a conclusão em `aidlc-docs/audit.md`
- [x] Apresentar a mensagem de conclusão e aguardar aprovação explícita

---

## Artefatos obrigatórios deste estágio

| Artefato | Caminho |
| -------- | ------- |
| Histórias de usuário | `aidlc-docs/inception/user-stories/stories.md` |
| Personas | `aidlc-docs/inception/user-stories/personas.md` |

---
