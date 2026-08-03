# Plano de NFR Requirements — U1 Fundação e Acesso

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Estágio**: CONSTRUCTION — NFR Requirements
**Criado em**: 2026-07-31T19:04:51Z

> **Escopo transversal.** Conforme o plano de execução aprovado, este estágio roda **uma única
> vez**, na U1. As decisões aqui valem para o sistema inteiro, não apenas para esta unidade.

---

## Como responder

**7 perguntas**. Preencha a letra após cada `[Answer]:` e avise no chat.

Duas resolvem regras bloqueantes ainda em aberto: a **Question 5** trata do SECURITY-10 e a
**Question 6** do PBT-09. Sem elas, o estágio não pode ser concluído sem finding.

---

# Parte A — Requisitos não funcionais

## Question 1 — Escala e horizonte de crescimento

Para que porte o sistema deve ser dimensionado?

A) **Porte atual apenas** — até ~400 alunos e ~30 turmas, conforme premissa P-01. Crescer além disso é problema futuro

B) **Porte atual com folga de 3 a 5 anos** — dimensionar para ~1.500 alunos sem reescrita

C) **Preparado para múltiplas unidades** — arquitetura pronta para a escola abrir filiais

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: C

> **Recomendação: B.** A diferença de custo entre A e B é próxima de zero — um banco relacional
> com índices adequados atende 1.500 alunos tão bem quanto 400. Já a opção C exige multi-unidade
> e permissões por filial, que estão explicitamente fora do escopo do MVP e custariam caro sem
> evidência de necessidade.

---

## Question 2 — Metas de desempenho

Qual o alvo de resposta das telas?

A) **Genérico** — todas as telas abaixo de 2 segundos, conforme RNF-26

B) **Diferenciado por criticidade** — telas de uso diário (tela inicial, lista da aula, lançamento) abaixo de 1 segundo; relatórios abaixo de 3 segundos

C) **Sem meta formal** — otimizar apenas se houver reclamação

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** As telas não têm a mesma importância. O professor abre a lista da aula em
> pé, na quadra, com rede móvel — ali um segundo importa. Um relatório mensal consultado uma vez
> por mês tolera três segundos sem prejuízo nenhum. A meta genérica da opção A trata as duas
> como iguais, e acabaria gastando esforço no lugar errado.

---

## Question 3 — Disponibilidade

Qual a expectativa de sistema no ar?

A) **Melhor esforço** — sem compromisso formal. Indisponibilidade eventual é aceitável e tratada quando ocorrer

B) **Alta disponibilidade com janela de manutenção** — compromisso informal de disponibilidade em horário de aula, manutenções fora desse período

C) **Compromisso formal de disponibilidade** — percentual contratado, com consequência em caso de descumprimento

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** A opção C introduz obrigação contratual que você não controla — a
> disponibilidade depende da Vercel e do provedor de banco, não de você. Assumi-la seria vender
> uma garantia de terceiros. A opção B estabelece o compromisso prático que importa: o sistema
> funciona no horário em que a escola treina, e manutenção acontece fora dele.
>
> **Consequência prática**: implantações devem ser feitas fora do horário de aula.

---

## Question 4 — Perda de dados aceitável

Em caso de falha grave do banco, quanto de informação a escola pode perder?

A) **Até 24 horas** — backup diário. Perde-se, no pior caso, os lançamentos de um dia

B) **Até 1 hora** — backup com recuperação para um ponto no tempo

C) **Nenhuma perda tolerável** — replicação síncrona

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: B.** A recuperação para um ponto no tempo é recurso padrão dos planos pagos de
> Postgres gerenciado, que o Technical Environment já exige — ou seja, custa zero a mais.
>
> A opção A parece suficiente até acontecer: perder um dia significa o dono relançar de memória
> todos os pagamentos recebidos naquele dia, sem ter como saber quais foram. A opção C é
> desproporcional para esta escala e encarece a infraestrutura sem necessidade.

---

## Question 5 — Cadeia de suprimentos de software ⚠️

> **Regra bloqueante.** O SECURITY-10 exige fixação de versões, varredura de vulnerabilidades,
> ausência de dependências não utilizadas, origem confiável e **geração de SBOM para
> implantações de produção**. Está pendente desde a Requirements Analysis.

Qual o nível de controle?

A) **Completo** — arquivo de bloqueio versionado, varredura automática de vulnerabilidades na integração contínua, atualização automatizada de dependências e SBOM gerado a cada implantação

B) **Sem SBOM** — arquivo de bloqueio e varredura de vulnerabilidades, com aceitação de risco documentada quanto ao SBOM

C) **Mínimo** — apenas arquivo de bloqueio versionado

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** No ecossistema JavaScript, tudo isso é praticamente gratuito: o arquivo de
> bloqueio já existe por padrão, a varredura é um comando na integração contínua, e o SBOM é
> gerado por um comando nativo do gerenciador de pacotes. O custo é de minutos de configuração,
> uma única vez.
>
> As opções B e C mantêm o SECURITY-10 como finding não conforme, exigindo registro formal de
> aceitação de risco — mais trabalho burocrático do que simplesmente cumprir a regra.

---

## Question 6 — Framework de testes de propriedade ⚠️

> **Regra bloqueante.** O PBT-09 exige que um framework seja escolhido, documentado e incluído
> nas dependências, com suporte a geradores personalizados, redução automática de casos e
> reprodutibilidade por semente.

A) **fast-check** — padrão do ecossistema TypeScript, integra-se ao Vitest, atende os três requisitos do PBT-09

B) Outro framework equivalente

C) **Não adotar** — deixa o PBT-09 não conforme e desativa a extensão na prática

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** É a escolha natural para a stack já definida e a única listada pelo
> próprio PBT-09 para TypeScript. As 10 propriedades identificadas no Functional Design da U1
> dependem dela.
>
> A opção C contradiz a decisão que você já tomou de ativar a extensão em modo Parcial.

---

## Question 7 — Manutenção após a entrega

Quem mantém o sistema depois da semana 8?

A) **Você, por contrato de manutenção mensal** — conforme previsto na proposta comercial

B) **Você, sob demanda** — sem contrato, acionado quando houver problema

C) **Um terceiro** — a documentação precisa ser suficiente para outro desenvolvedor assumir

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A**, com uma ressalva: **construa como se fosse C**. A resposta muda o nível de
> documentação exigido, e escrever para um sucessor desconhecido é o que impede o sistema de
> depender da sua memória. Também protege o cliente, e protege você — um sistema que só você
> consegue manter é uma obrigação vitalícia disfarçada de ativo.

---

# Parte B — Plano de execução

## B.1 Preparação

- [x] Confirmar as decisões das Questions 1 a 7 — **C, B, B, A, A, A, A**; contradição na Q1 detectada e resolvida por esclarecimento
- [x] Recarregar os 26 requisitos não funcionais do `requirements.md`
- [x] Recarregar as pendências de segurança em aberto

## B.2 Requisitos não funcionais consolidados

- [x] Criar `aidlc-docs/construction/u1-fundacao-e-acesso/nfr-requirements/nfr-requirements.md`
- [x] Consolidar requisitos de escala, desempenho, disponibilidade e recuperação
- [x] Consolidar requisitos de segurança, com estado de cada regra SECURITY — **15 regras avaliadas**
- [x] Consolidar requisitos de confiabilidade, manutenibilidade e usabilidade
- [x] Definir metas mensuráveis, com valor-alvo e forma de verificação — **52 requisitos (NFR-01 a NFR-52)**
- [x] Registrar os requisitos aplicáveis por unidade — escopo de sistema, aplicável às quatro
- [x] Registrar os riscos aceitos, com atribuição nominal da decisão

## B.3 Decisões de tecnologia

- [x] Criar `aidlc-docs/construction/u1-fundacao-e-acesso/nfr-requirements/tech-stack-decisions.md`
- [x] Registrar cada escolha com justificativa e alternativas descartadas
- [x] Resolver as decisões pendentes do Technical Environment — **Neon** (reversão de Supabase, justificada) e **Prisma**
- [x] Registrar a escolha do framework de testes de propriedade — **fast-check** (PBT-09 conforme)
- [x] Registrar as ferramentas de cadeia de suprimentos — **SECURITY-10 conforme**
- [x] Registrar as versões fixadas de runtime e ferramentas
- [x] Registrar as reversões de decisão em seção própria

## B.4 Verificação de conformidade

- [x] Verificar SECURITY-10 — ✅ **conforme**, sem necessidade de aceitação de risco
- [x] Verificar PBT-09 — ✅ **conforme**, item a item
- [x] Registrar o estado das pendências remanescentes — SECURITY-11 (NFR Design) e SECURITY-14 (Infrastructure Design)
- [x] Registrar conclusão em `audit.md` e atualizar `aidlc-state.md`

---
