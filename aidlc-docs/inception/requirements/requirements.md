# Requisitos — Sistema de Gestão da Escola de Vôlei UP

**Estágio**: INCEPTION — Requirements Analysis
**Profundidade**: Comprehensive
**Gerado em**: 2026-07-31T19:04:51Z
**Fontes**: `docs/vision.md`, `docs/tech-env.md`, `requirement-verification-questions.md`,
`requirements-clarification-questions.md`

---

## 1. Análise de intenção

| Aspecto | Avaliação |
| ------- | --------- |
| **Solicitação** | "Using AI-DLC, quero construir o sistema de gestão da Escola de Vôlei UP" |
| **Tipo** | New Project (greenfield) |
| **Clareza** | Clara — documentos de entrada fornecidos e ambiguidades resolvidas |
| **Escopo** | System-wide — múltiplos componentes (autenticação, cadastro, financeiro, relatórios) |
| **Complexidade** | Moderada — CRUD com regras de negócio não triviais em preço, matrícula e cobrança |
| **Profundidade adotada** | **Comprehensive** — projeto de cliente real, com dados pessoais de menores e controle financeiro |

**Justificativa da profundidade**: o sistema manipula CPF de terceiros, dados de menores de
idade e o financeiro do cliente. Erro em cálculo monetário ou vazamento de dado tem
consequência real, contratual e legal.

---

## 2. Contexto de negócio

A Escola de Vôlei UP controla alunos, turmas e pagamentos em planilhas de Excel — uma por
turma, refeita mensalmente. Desde abril de 2026 o registro deixou de ser confiável.

Dois problemas concretos:

1. **Conferência de turma.** Um aluno matricula-se numa turma e escolhe em quais dias treina.
   O professor não tem como saber quem é dele na aula do dia.
2. **Controle financeiro.** Não há somatória por turma, registro de despesas nem resultado.

**Objetivo**: substituir a planilha por um sistema confiável, operável pelo celular, com
acesso segregado entre dono e professores.

---

## 3. Atores

| Ator | Papel no sistema | Escopo de acesso |
| ---- | ---------------- | ---------------- |
| **Dono** | `DONO` | Acesso total: alunos, turmas, matrículas, financeiro, relatórios, usuários |
| **Professor** | `PROFESSOR` | Somente leitura, restrito às turmas sob sua responsabilidade, e limitado a **nome do aluno e turma** |
| **Aluno / responsável** | Não é usuário | Não acessa o sistema. Recebe aviso de vencimento por WhatsApp |

---

## 4. Invariantes do domínio

Regras que nenhum design pode violar.

| ID | Invariante |
| -- | ---------- |
| **INV-01** | Matrícula é a relação `aluno × turma × dias escolhidos`. A lista de chamada deriva de **turma + dia da semana**, nunca da turma isolada |
| **INV-02** | O valor mensal pertence à **matrícula**, não ao aluno nem à turma. Dois alunos da mesma turma podem pagar valores diferentes |
| **INV-03** | O dia de vencimento pertence à **matrícula**. Aluno com duas matrículas tem duas cobranças independentes |
| **INV-04** | Valores monetários são inteiros em centavos, em todas as camadas. Formatação para real só na apresentação |
| **INV-05** | Fuso horário `America/Sao_Paulo` para "vence hoje" e "aula de hoje". Persistência em UTC |
| **INV-06** | Professor acessa apenas `nome` do aluno e `turma`, e apenas das turmas sob sua responsabilidade. Allow list aplicada no servidor, na projeção da consulta |
| **INV-07** | O sistema é fonte de verdade a partir da data de corte. Histórico anterior não é migrado nem reconciliado |
| **INV-08** | Todo dado operacional — aluno, turma, matrícula, pagamento, despesa — pertence a **exatamente uma unidade**. Nenhuma consulta retorna dado fora das unidades do usuário autenticado. *(Acrescentado em 31/07/2026)* |

---

## 5. Requisitos funcionais

### 5.1 Autenticação e controle de acesso

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-01 | O sistema deve autenticar usuários por e-mail e senha | Q12 |
| RF-02 | O sistema deve suportar dois papéis: `DONO` e `PROFESSOR` | Q12 |
| RF-03 | O dono deve poder cadastrar, editar e desativar usuários professores | Q12=B |
| RF-04 | O professor deve visualizar apenas as turmas em que é o professor responsável | Q12=B, CQ5=A |
| RF-05 | O professor não deve acessar valores, telefones, CPF, data de nascimento ou dados de responsável, em nenhuma tela ou resposta do sistema | Cliente (LGPD) |
| RF-06 | O sistema deve encerrar a sessão por logout explícito e por expiração | SECURITY-12 |
| RF-07 | O sistema deve proteger o login contra tentativas repetidas (bloqueio ou atraso progressivo) | SECURITY-12 |

### 5.2 Alunos

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-08 | O sistema deve permitir cadastrar aluno com nome, data de nascimento e contato | Vision |
| RF-09 | Para aluno menor de 18 anos, os dados do responsável (nome, contato e CPF) são obrigatórios | Cliente, Q11=A |
| RF-10 | Para aluno maior de 18 anos, os dados de responsável não devem ser solicitados | Q11=A |
| RF-11 | O sistema deve permitir inativar um aluno, preservando integralmente seu histórico financeiro | Q10=A |
| RF-12 | O sistema não deve permitir exclusão definitiva de aluno com histórico financeiro | Q10=A (derivado) |
| RF-13 | O sistema deve permitir listar e buscar alunos por nome | Operacional |
| RF-14 | O dono deve poder consultar o histórico de pagamentos de um aluno específico | Q15=A |

### 5.3 Turmas

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-15 | O sistema deve permitir cadastrar turma com nome, nível, professor responsável e horário | Vision, CQ5=A |
| RF-16 | Cada turma define seus dias de funcionamento, em número livre (1 a 7 dias) | Q4=C |
| RF-17 | Cada turma define uma tabela de preços por quantidade de dias contratados (1 dia = valor X, 2 dias = valor Y, e assim por diante, conforme os dias que a turma oferece) | Q5=B, CQ2=A |
| RF-18 | Cada turma tem exatamente um professor responsável | CQ5=A |
| RF-19 | O sistema deve permitir inativar uma turma, preservando o histórico |Q10=A (derivado) |

### 5.4 Matrícula

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-20 | O sistema deve permitir matricular um aluno numa turma, escolhendo qualquer subconjunto dos dias que a turma oferece | Q4=C, INV-01 |
| RF-21 | Um aluno pode ter múltiplas matrículas simultâneas, em turmas distintas | Q6=B |
| RF-22 | Ao matricular, o sistema deve sugerir o valor da tabela da turma conforme a quantidade de dias escolhidos | RF-17 |
| RF-23 | O valor sugerido deve ser editável, permitindo desconto, bolsa parcial ou acordo específico. O valor final fica gravado na matrícula | CQ1=A |
| RF-24 | Matrícula com valor mensal igual a zero representa aluno isento (bolsa integral) | CQ4=A |
| RF-25 | Cada matrícula deve ter seu próprio dia de vencimento mensal | CQ3=A, INV-03 |
| RF-26 | O sistema deve registrar a taxa de matrícula cobrada na entrada do aluno | Vision |
| RF-27 | O sistema deve permitir encerrar uma matrícula, preservando o histórico financeiro | Q10=A |

### 5.5 Lista da aula do dia

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-28 | O sistema deve gerar a lista de alunos de uma turma **para um dia específico da semana**, contendo apenas os alunos cuja matrícula inclui aquele dia | INV-01 |
| RF-29 | A lista deve estar acessível ao professor responsável em no máximo 3 toques a partir da tela inicial | Q16=C, RNF-01 |
| RF-30 | Alunos e matrículas inativos não devem aparecer na lista | RF-11, RF-27 |

### 5.6 Financeiro — receitas

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-31 | O sistema deve permitir lançar um pagamento com: matrícula, valor, data, forma de pagamento e mês de referência | Q8=C |
| RF-32 | O lançamento de pagamento deve ser executável pelo celular em até 3 toques a partir da tela inicial | Vision, RNF-01 |
| RF-33 | O valor do pagamento deve corresponder ao valor gravado na matrícula; o sistema não controla pagamento parcial nem saldo | Q9=A |
| RF-34 | O sistema deve registrar pagamentos de taxa de matrícula de forma distinta de mensalidades | RF-26 |
| RF-35 | O sistema deve indicar, por matrícula e mês de referência, se o pagamento foi registrado | Q8=C |

### 5.7 Financeiro — despesas

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-36 | O sistema deve permitir lançar despesa com descrição, valor, data e categoria | Vision |
| RF-37 | O sistema deve oferecer uma lista fixa inicial de categorias de despesa | Q13=C |
| RF-38 | O dono deve poder criar novas categorias de despesa quando necessário | Q13=C |

### 5.8 Cobrança

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-39 | O sistema deve exibir, na tela inicial do dono, as matrículas cujo vencimento é o dia corrente | Q16=C |
| RF-40 | Para cada vencimento, o sistema deve oferecer um link `wa.me` com mensagem de cobrança pré-preenchida, destinado ao contato do responsável (menor) ou do próprio aluno (maior de 18) | Vision, Q11=A |
| RF-41 | Matrículas isentas (valor zero) não devem aparecer na lista de vencimentos | CQ4=A |

### 5.9 Relatórios

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-42 | O sistema deve apresentar a receita total por turma em um período | Vision |
| RF-43 | O sistema deve apresentar o resultado do período: receita total menos despesas | Vision |
| RF-44 | Os relatórios devem suportar três recortes: mês fechado, intervalo de datas personalizado e comparação entre meses | Q14=C |
| RF-45 | Os relatórios devem refletir o valor **efetivamente recebido**, não o valor de tabela — descontos e isenções devem estar corretamente representados | Q7, CQ1=A |
| RF-46 | O sistema deve apresentar a situação de inadimplência por matrícula e mês de referência | Q8=C |
| RF-47 | Os relatórios devem indicar a quantidade de alunos isentos | CQ4=A |

### 5.10 Tela inicial

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-48 | A tela inicial deve variar conforme o papel: para o dono, vencimentos do dia e atalho de lançamento; para o professor, suas turmas do dia | Q16=C |

### 5.11 Unidades *(acrescentado em 31/07/2026)*

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-52 | O sistema deve permitir cadastrar, editar e inativar unidades | Change request 31/07 |
| RF-53 | Todo usuário deve estar vinculado a uma ou mais unidades | INV-08 |
| RF-54 | Toda consulta de dado operacional deve ser escopada pelas unidades do usuário autenticado, aplicado no servidor | INV-08 |
| RF-55 | O usuário com acesso a mais de uma unidade deve poder alternar entre elas | Operacional |
| RF-56 | Os relatórios devem apresentar valores por unidade e o consolidado | RF-42, INV-08 |
| RF-57 | O professor deve visualizar apenas turmas da unidade à qual está vinculado | RF-04, INV-08 |
| RF-58 | O sistema deve operar corretamente com uma única unidade, sem exigir configuração adicional do usuário | Usabilidade |

> **RF-58 é o requisito que protege a adoção**: a escola tem uma unidade hoje. Se o recurso de
> múltiplas unidades introduzir uma etapa de seleção obrigatória na operação diária, ele piora
> o produto para o cenário real em nome de um cenário hipotético.

### 5.12 Auditoria

| ID | Requisito | Origem |
| -- | --------- | ------ |
| RF-49 | Todo lançamento financeiro deve registrar autor e data/hora de criação | SECURITY-13 |
| RF-50 | Toda criação ou alteração de matrícula deve registrar autor e data/hora | SECURITY-13 |
| RF-51 | Eventos de autenticação (sucesso, falha, negação de acesso) devem ser registrados | SECURITY-14 |

---

## 6. Requisitos não funcionais

### 6.1 Usabilidade

| ID | Requisito |
| -- | --------- |
| RNF-01 | Interface mobile-first. O celular é o dispositivo principal, não o alternativo |
| RNF-02 | O fluxo de lançar pagamento deve ser o caminho mais curto do produto: no máximo 3 toques a partir da tela inicial |
| RNF-03 | Interface integralmente em português do Brasil, incluindo mensagens de erro |
| RNF-04 | Linguagem do domínio, não de sistema. O operador tem pouca familiaridade com tecnologia |
| RNF-05 | Acessibilidade: contraste mínimo AA, alvos de toque de no mínimo 44px, rótulo em todo campo de formulário |

### 6.2 Correção de dados

| ID | Requisito |
| -- | --------- |
| RNF-06 | Valores monetários armazenados e computados como inteiros em centavos (INV-04) |
| RNF-07 | Cálculos financeiros (somatórias, receita por turma, resultado) devem ter cobertura obrigatória de testes |
| RNF-08 | Datas tratadas no fuso `America/Sao_Paulo` para determinação de "hoje" (INV-05) |

### 6.3 Segurança e privacidade

> Extensão **security/baseline** ativada em modo completo. Regras aplicáveis detalhadas na
> seção 9.

| ID | Requisito |
| -- | --------- |
| RNF-09 | Autorização verificada no servidor em toda operação, não apenas na interface |
| RNF-10 | Allow list de campos para o papel `PROFESSOR`, aplicada na projeção da consulta (INV-06) |
| RNF-11 | Validação de esquema em 100% das entradas, no servidor |
| RNF-12 | Senhas com hash adaptativo. Cookies de sessão `httpOnly`, `secure`, `sameSite` |
| RNF-13 | Cabeçalhos HTTP de segurança: CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` |
| RNF-14 | Nenhum segredo em código-fonte ou repositório |
| RNF-15 | CPF e telefone nunca em URL, log ou resposta destinada ao professor |
| RNF-16 | **LGPD**: minimização de dados; consentimento do responsável registrado na matrícula; política de retenção definida. A escola é a controladora dos dados |
| RNF-17 | Erros exibidos ao usuário devem ser genéricos, sem detalhes internos |

### 6.4 Confiabilidade

| ID | Requisito |
| -- | --------- |
| RNF-18 | Banco de dados com backup automático e retenção — requisito não negociável, dado que o sistema guarda o financeiro da escola |
| RNF-19 | Tratamento explícito de erro em toda chamada externa; falha fecha o acesso, nunca abre |

### 6.5 Testes

> Extensão **testing/property-based** ativada em modo **Parcial**: apenas PBT-02, PBT-03,
> PBT-07, PBT-08 e PBT-09 são bloqueantes.

| ID | Requisito |
| -- | --------- |
| RNF-20 | Cobertura mínima de 70% em testes unitários |
| RNF-21 | Testes de propriedade obrigatórios sobre invariantes de cálculo monetário e derivação da lista por dia |
| RNF-22 | Teste de autorização que falha se qualquer resposta destinada ao professor contiver campo fora da allow list |
| RNF-23 | Testes end-to-end dos fluxos críticos: login, cadastro de menor, matrícula com múltiplos dias, lista da aula do dia, lançamento de pagamento, relatório por turma |
| RNF-24 | Portão de CI: lint, verificação de tipos e testes unitários antes de qualquer integração |

### 6.6 Escala e desempenho

| ID | Requisito |
| -- | --------- |
| RNF-25 | Dimensionado para porte pequeno/médio: até ~400 alunos e ~30 turmas. Escala maior não é requisito |
| RNF-26 | Telas de uso diário devem responder em menos de 2 segundos em conexão móvel típica |

---

## 7. Restrições

| ID | Restrição | Origem |
| -- | --------- | ------ |
| RES-01 | Stack obrigatória: Next.js App Router, TypeScript, Tailwind CSS, Prisma, PostgreSQL | tech-env |
| RES-02 | Hospedagem em Vercel plano Pro (o plano Hobby veda uso comercial) | tech-env |
| RES-03 | Banco PostgreSQL gerenciado em plano pago, com backup | tech-env, RNF-18 |
| RES-04 | Identidade visual do cliente (logo e cores) é restrição de design, não sugestão | Vision |
| RES-05 | Sem processamento de pagamento online | Cliente |
| RES-06 | Sem WhatsApp Business API — apenas link `wa.me` | Cliente |
| RES-07 | Prazo-alvo de 8 semanas conforme proposta comercial | proposta-comercial.md |

---

## 8. Fora de escopo

| Item | Fase alvo |
| ---- | --------- |
| Site institucional público | 2 |
| Portal de acesso para alunos e responsáveis | 2 |
| Envio automático de WhatsApp | 2 |
| Pagamento online (Pix, cartão, recorrência) | 2 |
| Registro de presença e histórico de frequência | 2 |
| Pagamento parcial e controle de saldo | — |
| ~~Múltiplas unidades~~ — **movido para o escopo em 31/07/2026**, ver seção 5.11 | — |
| Aplicativo nativo | — |
| Migração do histórico financeiro anterior à data de corte | — |

---

## 9. Conformidade com extensões

### 9.1 Segurança (modo completo — todas bloqueantes)

| Regra | Situação nesta fase | Observação |
| ----- | ------------------- | ---------- |
| SECURITY-01 Criptografia em repouso e trânsito | ✅ Capturada | RES-03; banco gerenciado com TLS e criptografia |
| SECURITY-02 Log de acesso em intermediários de rede | ⚪ N/A | Arquitetura serverless gerenciada, sem load balancer ou API gateway próprios |
| SECURITY-03 Log de aplicação | ✅ Capturada | RF-51 |
| SECURITY-04 Cabeçalhos HTTP | ✅ Capturada | RNF-13 |
| SECURITY-05 Validação de entrada | ✅ Capturada | RNF-11 |
| SECURITY-06 Políticas de menor privilégio | ⚪ N/A | Sem IAM próprio; controle de acesso é de aplicação (SECURITY-08) |
| SECURITY-07 Configuração restritiva de rede | ⚪ N/A | Sem VPC, sub-redes ou security groups sob gestão do projeto |
| SECURITY-08 Controle de acesso na aplicação | ✅ Capturada | RNF-09, RNF-10, RF-04, RF-05 |
| SECURITY-09 Hardening e prevenção de má configuração | ✅ Capturada | RNF-17 |
| SECURITY-10 Cadeia de suprimentos | ⚠️ Pendente | Lockfile e scanner de vulnerabilidades a definir na fase de NFR/Construction. **SBOM ainda não endereçado** |
| SECURITY-11 Design seguro | ⚠️ Pendente | Rate limiting e isolamento de módulos críticos a definir no design |
| SECURITY-12 Autenticação e credenciais | ⚠️ Parcial | RF-06, RF-07, RNF-12 cobrem sessão, força bruta e hash. **MFA para conta administrativa ainda não endereçado** |
| SECURITY-13 Integridade de software e dados | ✅ Capturada | RF-49, RF-50 |
| SECURITY-14 Alertas e monitoramento | ⚠️ Pendente | RF-51 cobre registro. **Alertas e retenção de 90 dias ainda não endereçados** |
| SECURITY-15 Tratamento de exceções e padrões seguros | ✅ Capturada | RNF-19, RNF-17 |

**Pendências de segurança**: SECURITY-10 (SBOM), SECURITY-11 (rate limiting), SECURITY-12
(MFA administrativo) e SECURITY-14 (alertas e retenção de logs) não estão totalmente
endereçados nos requisitos. Não são bloqueantes **nesta fase** porque pertencem naturalmente
às etapas de NFR Requirements, NFR Design e Infrastructure Design. **Serão bloqueantes lá.**

### 9.2 Testes baseados em propriedades (modo Parcial)

| Regra | Situação nesta fase |
| ----- | ------------------- |
| PBT-02 Round-trip | ⚪ N/A nesta fase — avaliada em Functional Design e Code Generation |
| PBT-03 Invariantes | ✅ Antecipada — RNF-21 e a seção 4 já declaram os invariantes a testar |
| PBT-07 Qualidade dos geradores | ⚪ N/A nesta fase — avaliada em Code Generation |
| PBT-08 Shrinking e reprodutibilidade | ⚪ N/A nesta fase — avaliada em Code Generation e Build and Test |
| PBT-09 Seleção de framework | ⚪ N/A nesta fase — avaliada em NFR Requirements |

Sem findings bloqueantes de PBT nesta fase.

---

## 10. Premissas assumidas

| # | Premissa | Risco se errada |
| - | -------- | --------------- |
| P-01 | Porte de até ~400 alunos e ~30 turmas | Baixo — arquitetura suporta folga |
| P-02 | A data de corte será a data de início de uso do sistema | Baixo — decidido com o cliente |
| P-03 | Turmas têm entre 1 e 7 dias de funcionamento | Baixo |
| P-04 | Um único dono/administrador | Médio — mais de um exigiria gestão de permissões |
| P-05 | Contato do responsável é número de WhatsApp válido | Médio — afeta o recurso de cobrança |

## 11. Informações pendentes do cliente

Não bloqueiam o design nem a implementação; bloqueiam a **entrada em produção**.

| # | Pendência |
| - | --------- |
| I-01 | Quantidade de alunos e turmas ativos |
| I-02 | Turmas reais: nome, nível, dias e horários |
| I-03 | Valores de taxa de matrícula e tabela de preços por turma |
| I-04 | Texto padrão da mensagem de cobrança |
| I-05 | Códigos hexadecimais da identidade visual e fonte institucional |
| I-06 | Quantidade de professores e seus dados de acesso |
| I-07 | Categorias iniciais de despesa |

---

## 12. Resumo

Sistema de gestão web, mobile-first, para uso interno de uma escola de vôlei, com **51
requisitos funcionais** e **26 não funcionais**.

O núcleo do sistema são três decisões de modelagem, registradas como invariantes: a matrícula
carrega os **dias escolhidos**, o **valor mensal** e o **dia de vencimento**. Delas derivam a
lista da aula do dia, o controle de inadimplência, o tratamento de descontos e bolsas, e os
relatórios por turma.

Segurança está ativa em modo completo e privacidade é requisito de primeira ordem: o sistema
armazena CPF de responsáveis e dados de menores de idade, e o acesso do professor é uma allow
list de dois campos, aplicada no servidor.
