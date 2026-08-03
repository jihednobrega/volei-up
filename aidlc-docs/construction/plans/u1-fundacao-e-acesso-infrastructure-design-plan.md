# Plano de Infrastructure Design — U1 Fundação e Acesso

**Projeto**: Sistema de Gestão da Escola de Vôlei UP
**Estágio**: CONSTRUCTION — Infrastructure Design
**Criado em**: 2026-07-31T19:04:51Z

> **Escopo de sistema.** Roda uma única vez, na U1. **Último estágio de design antes da geração
> de código.**

---

## Como responder

**6 perguntas**. Preencha a letra após cada `[Answer]:` e avise no chat.

As **Questions 3 e 4** fecham o **SECURITY-14** — a última pendência de segurança do projeto
inteiro.

---

# Parte A — Decisões de infraestrutura

## Question 1 — Ambientes

Quantos ambientes o projeto terá?

A) **Dois** — desenvolvimento local e produção. Homologação acontece em produção, antes de o cliente usar

B) **Três** — desenvolvimento local, homologação e produção, com bancos separados

C) **Três, com banco efêmero por ramo** — cada ramo de trabalho ganha um banco próprio, descartado ao fim

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: B

> **Recomendação: B.** A decisão Q5=B do Units Generation prevê **homologação a cada unidade**,
> com o cliente validando antes de a unidade ir para produção. Isso exige um ambiente onde ele
> possa mexer sem risco — inclusive lançar pagamentos de teste, que não podem contaminar o
> financeiro real.
>
> A opção A economiza um banco e cria um problema sério a partir da U3: não existe lugar seguro
> para o dono experimentar. A opção C é excelente prática, porém desproporcional para um
> desenvolvedor trabalhando sozinho.

---

## Question 2 — Região

Onde hospedar a aplicação e o banco?

A) **Ambos no Brasil**, quando disponível na região do provedor

B) **Ambos nos Estados Unidos** (leste), região padrão e mais barata

C) **Aplicação em borda global, banco nos Estados Unidos**

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A**, se ambos os provedores tiverem região brasileira no plano contratado.
> A latência entre aplicação e banco é o que mais pesa: cada tela faz várias consultas, e
> 150 ms de ida e volta por consulta consomem a meta de menos de um segundo do NFR-07.
>
> **O ponto que decide**: aplicação e banco precisam estar na **mesma região**, qualquer que
> seja ela. Separá-los é o erro que a opção C comete — borda global reduz a latência do primeiro
> byte e aumenta a de cada consulta, piorando justamente as telas que mais importam.

---

## Question 3 — Destino e retenção de registros ⚠️

> **Regra bloqueante.** O SECURITY-14 exige retenção mínima de **90 dias** e que a aplicação
> **não possa apagar seus próprios registros**.

**Observação relevante**: os eventos de segurança deste sistema já são gravados na tabela
`RegistroAuditoria`, no Postgres, de forma permanente e sem operação de exclusão. Isso já
excede 90 dias. A questão remanescente é o destino dos **erros de aplicação**.

A) **Eventos de segurança no banco, erros de aplicação nos registros da plataforma** — sem serviço externo. A retenção dos erros fica limitada ao que a plataforma oferece

B) **Serviço externo de registros** para erros de aplicação, com retenção configurável, além dos eventos de segurança no banco

C) **Tudo no banco** — inclusive erros de aplicação, em tabela própria

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** O SECURITY-14 fala de retenção de registros **relevantes para
> segurança** — e esses já estão no banco, permanentes, imutáveis pela aplicação. Erro de
> aplicação tem outra finalidade: diagnosticar um problema relatado, geralmente nas horas ou
> dias seguintes.
>
> A opção B acrescenta custo mensal recorrente ao cliente por um benefício marginal nesta
> escala. A opção C parece elegante, mas mistura registro operacional com dado de negócio no
> mesmo banco, e faz o volume de erros competir por espaço com o financeiro da escola.

---

## Question 4 — Alertas de segurança ⚠️

> **Regra bloqueante.** O SECURITY-14 exige alertas para falhas repetidas de autenticação,
> tentativas de escalonamento de privilégio e violações de autorização.

A) **Verificação periódica sobre a auditoria** — uma rotina agendada consulta a tabela em busca de padrões suspeitos e notifica você por e-mail

B) **Alertas do serviço externo de registros** — depende de escolher B na Question 3

C) **Sem alertas** — aceitação de risco documentada. Os eventos ficam registrados, mas ninguém é avisado

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Aproveita o que já existe: os eventos estão no banco, e a plataforma
> oferece agendamento de rotinas no plano já contratado. Uma consulta periódica que detecte,
> por exemplo, muitas falhas de autenticação na mesma janela cobre exatamente o que a regra
> pede, sem serviço adicional.
>
> **Destinatário**: você, não o cliente. O dono da escola não sabe o que fazer com "12 falhas
> de autenticação na última hora" — e alerta que ninguém entende é ruído, não proteção.
>
> A opção C deixa o SECURITY-14 não conforme e exige aceitação de risco formal.

---

## Question 5 — Domínio

Como o sistema será acessado?

A) **Domínio próprio da escola** — algo como `sistema.dominiodaescola.com.br`, registrado em nome dela

B) **Subdomínio da plataforma** — endereço gerado automaticamente, sem custo nem configuração

C) **Domínio próprio registrado por você**, transferido ao cliente na entrega

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** Registrado **em nome da escola**, como já está definido na proposta
> comercial. Custa cerca de R$ 50 por ano e garante que o sistema pertença ao cliente de fato.
>
> A opção C parece cortês e é uma armadilha: um domínio no seu nome significa que, no dia em
> que a relação terminar, o sistema da escola depende de você renovar um registro. A opção B
> funciona tecnicamente, mas dá ao cliente um endereço que ele não controla.

---

## Question 6 — Segredos e provisionamento

Como gerenciar variáveis sensíveis e criar a infraestrutura?

A) **Segredos no painel da plataforma; infraestrutura criada manualmente**, com o passo a passo documentado

B) **Segredos no painel; infraestrutura como código** desde o início

C) **Cofre de segredos dedicado e infraestrutura como código**

X) Outro (descreva após a tag [Answer]: abaixo)

[Answer]: A

> **Recomendação: A.** A infraestrutura deste projeto são três recursos: um projeto na
> plataforma, um banco e um domínio. Descrevê-los como código custaria mais tempo do que
> criá-los, e o passo a passo documentado atende o NFR-42 — o sucessor precisa saber **como
> recriar**, não necessariamente ter um script.
>
> As opções B e C são corretas em escala maior. Aqui seriam cerimônia sem retorno.

---

# Parte B — Categorias avaliadas e consideradas não aplicáveis

> Registradas explicitamente, conforme a regra exige que nenhuma categoria seja pulada sem
> justificativa.

| Categoria | Situação | Justificativa |
| --------- | -------- | ------------- |
| **Mensageria** | ⚪ N/A | Nenhuma operação assíncrona. O aviso de cobrança é manual, por link. Não há processamento em segundo plano além da rotina de alertas |
| **Rede** | ⚪ N/A | Balanceamento, terminação TLS e roteamento são geridos pela plataforma. O projeto não administra VPC, sub-rede nem grupo de segurança |
| **Infraestrutura compartilhada** | ⚪ N/A | Aplicação única, implantada de uma vez. As quatro unidades são fases de construção, não artefatos separados. Não há recurso compartilhado entre unidades a coordenar |

**Nota sobre multi-unidade**: a separação por unidade da escola é **lógica**, no modelo de
dados (INV-08), e não física. Não há isolamento de infraestrutura por filial — o que seria
desproporcional e não foi pedido.

---

# Parte C — Plano de execução

## C.1 Preparação

- [x] Confirmar as decisões das Questions 1 a 6 — **B, A, A, A, A, A**; sem ambiguidade
- [x] Recarregar os 7 componentes lógicos do NFR Design
- [x] Recarregar os requisitos de disponibilidade, recuperação e segurança

## C.2 Design de infraestrutura

- [x] Criar `aidlc-docs/construction/u1-fundacao-e-acesso/infrastructure-design/infrastructure-design.md`
- [x] Mapear cada componente lógico ao recurso — **7 de 7; cinco não exigem recurso algum**
- [x] Especificar o serviço de computação — Vercel Pro, região brasileira
- [x] Especificar o banco de dados — Neon pago, mesma região, backup diário, retenção de 7 dias
- [x] Especificar a observabilidade — eventos no banco (permanente), erros na plataforma, alertas por rotina
- [x] Especificar a gestão de segredos — variáveis de ambiente por ambiente
- [x] Registrar os custos recorrentes — **~US$ 45/mês, em nome do cliente**, com três serviços deliberadamente não contratados

## C.3 Arquitetura de implantação

- [x] Criar `aidlc-docs/construction/u1-fundacao-e-acesso/infrastructure-design/deployment-architecture.md`
- [x] Documentar os ambientes e a promoção entre eles — três ambientes, sem produção sem homologação prévia
- [x] Documentar o fluxo de implantação e seus portões — migração **antes** da aplicação
- [x] Documentar a estratégia de migração de banco a partir da U2 — incluindo migração em duas etapas
- [x] Documentar o procedimento de recuperação — 6 passos, com comunicação da perda ao cliente
- [x] Documentar a janela de manutenção e a restrição de horário de aula
- [x] Documentar a política de reversão — **nunca reverter migração com dados reais**

## C.4 Verificação

- [x] Verificar SECURITY-14 — ✅ **conforme**, sem aceitação de risco
- [x] Verificar SECURITY-01 — ✅ conforme
- [x] Verificar que todo componente lógico tem infraestrutura correspondente — ✅ 7 de 7
- [x] Confirmar que nenhuma pendência de segurança permanece aberta — ✅ **12 conformes, 3 N/A, 0 abertas**
- [x] Registrar conclusão em `audit.md` e atualizar `aidlc-state.md`

---
