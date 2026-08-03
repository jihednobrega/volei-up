# Plano de Functional Design — U1 Fundação e Acesso

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Unidade**: U1 — Fundação e Acesso
**Estágio**: CONSTRUCTION — Functional Design
**Criado em**: 2026-07-31T19:04:51Z

**Escopo da unidade**: US-01, US-02, US-03, US-19 (mínima), US-20
**Componentes**: C-01 Dinheiro · C-02 Calendário · C-03 Acesso · C-04 Auditoria
**Invariantes**: INV-04, INV-05, INV-06 (estrutura)

---

## Como responder

**8 perguntas** sobre regras de negócio desta unidade. Preencha a letra após cada `[Answer]:`
e avise no chat.

Três delas merecem sua atenção especial e estão marcadas: a **Question 3** aponta uma lacuna
que encontrei nos requisitos, e as **Questions 5 e 7** tratam de regras de segurança
bloqueantes que ainda não foram endereçadas.

---

# Parte A — Regras de negócio da U1

## Question 1 — Modelo de usuário

Como representar dono e professores?

A) **Uma entidade de usuário com papel** — mesma tabela, campo de papel distinguindo `DONO` de `PROFESSOR`

B) **Entidades separadas** — uma para o dono, outra para professores

C) **Usuário com papel, e uma entidade de professor à parte** — o usuário serve ao acesso; o professor é um registro de domínio, vinculado a turmas

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Na U2 a turma precisa apontar para um professor responsável, e com a
> opção A esse vínculo é direto ao usuário. A opção C separa conceitos que aqui não têm razão
> de existir separados — não há professor sem acesso ao sistema, nem acesso de professor sem
> professor. A opção B duplicaria toda a lógica de autenticação.

---

## Question 2 — Senha inicial e primeiro acesso

Como um professor recebe seu acesso?

A) **O dono define a senha inicial** e a informa ao professor pessoalmente. O professor pode trocá-la depois

B) **O dono define a senha inicial e o sistema exige a troca no primeiro acesso**

C) **O sistema gera uma senha aleatória**, exibida uma única vez ao dono no momento do cadastro

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** A troca obrigatória no primeiro acesso garante que a senha em uso não é
> conhecida pelo dono — o que importa se algum dia houver disputa sobre quem acessou o quê. O
> custo é uma tela a mais. A opção C é mais segura, porém frágil na prática: o dono vai anotar
> a senha no WhatsApp, e aí o ganho evapora.

---

## Question 3 — Recuperação de senha ⚠️

> **Lacuna identificada.** Nenhum requisito trata de esquecimento de senha. Com dois perfis de
> usuário e senha trocada no primeiro acesso, isso vai acontecer.

Como recuperar o acesso de quem esqueceu a senha?

A) **O dono redefine a senha do professor** pela tela de gestão de usuários. O dono, se esquecer a própria, depende de intervenção técnica sua

B) **Recuperação por e-mail** — link de redefinição com validade curta, para qualquer usuário

C) **Fora do escopo do MVP** — tratado manualmente quando ocorrer

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Resolve o caso comum (professor esquece) com esforço mínimo e sem
> depender de serviço de e-mail, que hoje não está no escopo. O caso raro (o dono esquece) fica
> com você — e nesse caso vale combinar isso explicitamente com o cliente, para não virar
> chamado de emergência.
>
> A opção B é mais completa, porém acrescenta serviço de e-mail transacional ao escopo,
> ampliando o custo já discutido. A opção C tem o risco de o cliente ficar fora do próprio
> sistema num sábado.

---

## Question 4 — Proteção contra tentativas repetidas

O SECURITY-12 exige proteção contra força bruta. Qual mecanismo?

A) **Atraso progressivo** — cada falha aumenta o tempo de espera da tentativa seguinte

B) **Bloqueio temporário da conta** após um número de falhas, liberado automaticamente após um intervalo

C) **Bloqueio permanente** até intervenção do dono

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Frustra ataque automatizado sem nunca deixar um usuário legítimo
> trancado para fora. A opção B cria um vetor de negação de serviço: alguém que saiba o e-mail
> do dono pode bloqueá-lo de propósito. A opção C tem o mesmo problema, agravado.

---

## Question 5 — MFA para a conta administrativa ⚠️

> **Regra bloqueante pendente.** O SECURITY-12 determina que MFA **deve ser suportado** para
> contas administrativas. Está pendente desde a Requirements Analysis.

Existe uma tensão real aqui: o dono tem perfil técnico baixo, opera em sessões de segundos na
beira da quadra, e MFA obrigatório pode simplesmente inviabilizar a adoção do sistema.

A) **Suportado, porém opcional** — o dono pode ativar MFA por aplicativo autenticador se quiser; permanece desativado por padrão

B) **Obrigatório para o papel `DONO`** — cumpre a regra na leitura mais estrita

C) **Fora do escopo, com aceitação de risco documentada** — registrada formalmente como desvio consciente

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** A regra diz "MUST be supported", não "must be enforced" — oferecer o
> recurso satisfaz a exigência sem impor ao usuário uma barreira que ele não tem repertório
> para atravessar. A opção B é mais segura no papel e provavelmente pior na prática: um dono
> que não consegue entrar volta para a planilha. A opção C exige registro formal de aceitação
> de risco e mantém o finding de segurança em aberto.

---

## Question 6 — Duração da sessão

Por quanto tempo o usuário permanece autenticado?

A) **Sessão curta** — expira em algumas horas de inatividade

B) **Sessão longa** — permanece por dias, renovada a cada uso

C) **Curta para o dono, longa para o professor** — o dono acessa dado sensível; o professor vê apenas nomes

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** O dono usa o sistema em rajadas de segundos, várias vezes ao dia, no
> celular. Exigir nova entrada a cada sessão destruiria a meta de três toques do RNF-02. O
> celular já tem bloqueio de tela como primeira barreira. A opção C é defensável em teoria, mas
> na prática pune justamente o usuário que mais usa o sistema.

---

## Question 7 — Conteúdo do registro de auditoria ⚠️

> **Atenção ao SECURITY-13.** Seu critério de verificação exige que alterações de dados
> críticos sejam registradas com **autor, data/hora e valores antes e depois**. Os requisitos
> RF-49 e RF-50 mencionam apenas autor e data.

O que gravar em cada alteração?

A) **Apenas metadados** — autor, data/hora, tipo de operação e alvo

B) **Metadados mais valores antes e depois** dos campos alterados — atende o SECURITY-13 integralmente

C) **Metadados, com valores antes e depois somente em alterações financeiras e de matrícula**

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> **Recomendação: C.** Atende o SECURITY-13 onde ele realmente importa — dinheiro e matrícula,
> que são os dados críticos deste sistema — sem inflar o registro com o histórico de cada
> correção de nome. Se escolher A, o SECURITY-13 vira finding não conforme e precisará de
> aceitação de risco documentada.
>
> **Cuidado de privacidade**: o registro de auditoria não pode conter CPF nem senha, nem mesmo
> como valor anterior (RNF-15, SECURITY-03).

---

## Question 8 — Tela inicial mínima da U1

O que a tela inicial mostra nesta unidade, antes de existirem alunos, turmas e lançamentos?

A) **Navegação e identificação** — nome da escola, usuário autenticado, menu e botão de sair. Nada além disso

B) **Navegação mais estados vazios já preparados** — as áreas de vencimentos e turmas do dia já aparecem, indicando que ainda não há dados

C) **Apenas um redirecionamento** — o dono cai direto na gestão de usuários; o professor, numa tela informativa

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** Os estados vazios são construídos uma vez e permanecem — na U4 eles
> continuam sendo exibidos quando não houver vencimentos no dia, o que é critério de aceite da
> US-19. Além disso, a estrutura da tela fica definida desde o início, e as unidades seguintes
> preenchem em vez de reorganizar.

---

# Parte B — Plano de execução

## B.1 Preparação

- [ ] Confirmar as decisões das Questions 1 a 8
- [ ] Recarregar a definição da U1 e suas 5 histórias
- [ ] Recarregar as assinaturas dos componentes C-01 a C-04

## B.2 Entidades de domínio

- [ ] Criar `aidlc-docs/construction/u1-fundacao-e-acesso/functional-design/domain-entities.md`
- [ ] Definir a entidade de usuário, com papel e estado de ativação
- [ ] Definir a entidade de sessão e seu ciclo de vida
- [ ] Definir a entidade de registro de auditoria
- [ ] Definir a entidade de controle de tentativas de acesso
- [ ] Registrar relacionamentos, restrições e índices necessários
- [ ] Registrar os tipos de núcleo: `Centavos`, `DiaSemana`, `Mes`

## B.3 Modelo de lógica de negócio

- [ ] Criar `aidlc-docs/construction/u1-fundacao-e-acesso/functional-design/business-logic-model.md`
- [ ] Detalhar o fluxo de autenticação, incluindo falha e proteção contra repetição
- [ ] Detalhar o fluxo de troca de senha e de redefinição
- [ ] Detalhar o fluxo de criação e desativação de professor
- [ ] Detalhar o comportamento das guardas de papel
- [ ] Detalhar a estrutura do módulo restrito `lib/db/professor/`
- [ ] Detalhar as operações do núcleo Dinheiro e Calendário
- [ ] Registrar a seção **Propriedades Testáveis** por componente (PBT-01)

## B.4 Regras de negócio

- [ ] Criar `aidlc-docs/construction/u1-fundacao-e-acesso/functional-design/business-rules.md`
- [ ] Enumerar as regras com identificador, condição e consequência
- [ ] Registrar as regras de validação de senha
- [ ] Registrar as regras de autorização por papel
- [ ] Registrar as regras de auditoria: o que se grava e o que **nunca** se grava
- [ ] Registrar os cenários de erro e o comportamento esperado em cada um
- [ ] Registrar os casos de borda de data e de valor monetário

## B.5 Componentes de interface

- [ ] Criar `aidlc-docs/construction/u1-fundacao-e-acesso/functional-design/frontend-components.md`
- [ ] Definir a hierarquia de componentes das telas de entrada, gestão de usuários e tela inicial
- [ ] Definir propriedades e estado de cada componente
- [ ] Definir os fluxos de interação do usuário
- [ ] Definir as regras de validação de formulário no cliente
- [ ] Registrar quais ações de servidor cada componente aciona
- [ ] Registrar os requisitos de acessibilidade e de alvo de toque

## B.6 Validação

- [ ] Verificar que as 5 histórias da U1 estão integralmente cobertas
- [ ] Verificar conformidade com SECURITY-12 e SECURITY-13
- [ ] Verificar que os invariantes INV-04, INV-05 e INV-06 têm desenho correspondente
- [ ] Registrar conclusão em `audit.md` e atualizar `aidlc-state.md`

---
