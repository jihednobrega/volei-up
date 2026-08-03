# Story Generation Plan — Ciclo UI/UX

**Estágio**: INCEPTION — User Stories, Parte 1 (Planejamento)
**Gerado em**: 2026-08-03T21:20:00Z
**Papel assumido**: product owner
**Base**: `requirements-ui-ux-redesign.md`, `user-stories-assessment-ui-ux.md`

**Cada questão traz a opção recomendada e a justificativa.** Responda preenchendo a letra após `[Answer]:`.

---

# Parte A — Questões

## Question 1 — Numeração e convivência com as histórias existentes

Já existem **US-01 a US-20** e as personas **P-01 a P-03**, do ciclo original, todas aprovadas. Como as histórias deste ciclo devem conviver com elas?

A) **Numerar como `US-UI-01`, `US-UI-02`… em arquivo próprio (`stories-ui-ux.md`), referenciando as histórias originais que cada uma afeta** ✅ **(Recomendado)**

B) Continuar a numeração corrente — `US-21`, `US-22`… — no mesmo arquivo `stories.md`

C) Reescrever as histórias originais afetadas, incorporando as mudanças de UI aos critérios de aceite já existentes

X) Other (please describe after [Answer]: tag below)

> **Recomendo A.** O prefixo torna imediatamente legível que a história pertence ao ciclo de interface, o que importa quando alguém abrir o repositório daqui a seis meses e precisar saber por que "lançar pagamento" tem duas especificações. B mistura dois ciclos com naturezas diferentes num arquivo só. **C é ativamente perigoso**: reescrever US-14 (lançar pagamento) para incluir a confirmação alteraria uma história já aprovada e implementada, apagando o registro do que foi contratado originalmente.

[Answer]: A

---

## Question 2 — A persona de acessibilidade

O ciclo tem 8 requisitos bloqueantes de acessibilidade, 2 deles WCAG **nível A**. Nenhuma das 3 personas existentes cobre essa dimensão.

A) **Criar a persona P-04, descrevendo quem navega por teclado ou leitor de tela dentro deste produto específico** ✅ **(Recomendado)**

B) Não criar persona; tratar acessibilidade como requisito não-funcional transversal, sem dono

C) Acrescentar a dimensão de acessibilidade às 3 personas existentes, em vez de criar uma quarta

X) Other (please describe after [Answer]: tag below)

> **Recomendo A**, com uma ressalva honesta sobre honestidade de persona: não sei se a escola tem hoje algum usuário com deficiência, e **não vou inventar um**. A persona será construída sobre o que é verificável — o produto é operado sob sol na quadra, por gente com uma mão ocupada segurando prancheta ou celular, e o `globals.css:79` já documenta a preocupação com legibilidade sob luz forte. Acessibilidade aqui serve tanto uso permanente quanto situacional, e a persona vai dizer isso em vez de fingir um perfil clínico.
>
> C dilui: acrescentar "e às vezes usa teclado" ao dono não cria dono para os requisitos. B é o estado atual, e é o que faz os 8 requisitos virarem checklist sem narrativa.

[Answer]: A

---

## Question 3 — Abordagem de quebra das histórias

Qual estratégia de organização?

A) **Journey-Based** — histórias seguem o fluxo real do usuário (lançar pagamento, consultar lista, conferir o mês)

B) Feature-Based — organizadas por capacidade do sistema (estados de carregamento, confirmações, densidade)

C) Persona-Based — agrupadas por tipo de usuário

D) **Híbrida: Journey-Based como eixo principal, com um agrupamento Persona-Based para a persona nova** ✅ **(Recomendado)**

X) Other (please describe after [Answer]: tag below)

> **Recomendo D**, e a regra de decisão é explícita para não virar "híbrido" vago: uma história vai para o eixo de jornada **quando existe um fluxo concreto que o usuário percorre** (lançar pagamento, abrir a lista de alunos, fechar o mês). Vai para o agrupamento da persona nova **quando o requisito atravessa todas as telas e não pertence a nenhum fluxo específico** — foco visível, skip link, ordem de tabulação.
>
> A puro deixa os requisitos de acessibilidade transversais sem lugar. B produz histórias que descrevem o sistema em vez do usuário — "o sistema deve exibir skeleton" não é história. C fragmenta o fluxo de pagamento em três narrativas quase idênticas.

[Answer]: D

---

## Question 4 — Formato dos critérios de aceite

Os critérios precisam servir a duas coisas ao mesmo tempo: aprovação sua a cada fase, e conversão em teste Playwright.

A) **Formato Given/When/Then (Gherkin), com o valor mensurável embutido no Then** ✅ **(Recomendado)**

B) Lista de checagens declarativas ("o foco é visível no elemento correto")

C) Given/When/Then apenas para as histórias de comportamento; lista declarativa para as visuais

X) Other (please describe after [Answer]: tag below)

> **Recomendo A**, com a exigência de que todo `Then` carregue número quando houver número disponível. A diferença prática:
>
> - Fraco: *"Então o contraste da borda é adequado"*
> - Forte: *"Então a borda do campo tem contraste ≥ 3:1 contra a superfície (hoje 1,93:1)"*
>
> É o mesmo padrão dos 13 critérios anti-IA dos requisitos, que são verificáveis por grep. O ciclo original já usa critérios de aceite nas 20 histórias, então o formato mantém consistência. C introduz duas gramáticas sem ganho.

[Answer]: A

---

## Question 5 — Granularidade

Quantas histórias para o escopo definido no assessment?

A) **Granularidade média — 8 a 12 histórias**, uma por unidade de valor percebido ✅ **(Recomendado)**

B) Granularidade fina — 15 a 20 histórias, uma por requisito funcional

C) Granularidade grossa — 4 a 6 épicos, um por fase do plano

X) Other (please describe after [Answer]: tag below)

> **Recomendo A.** O critério INVEST pede *Small* mas também *Valuable*: uma história por requisito (B) produz itens como "o placeholder deve ter contraste 4,5:1", que é critério de aceite, não história. Já os épicos de C não são *Testable* nem *Small* — "Fase 1 concluída" não é verificável como unidade.
>
> Com 8 a 12 histórias, cada uma tem começo, meio e fim para alguém que usa o sistema, e cabe numa conferência em tela ao fim da fase.

[Answer]: A

---

## Question 6 — Tratamento do escopo excluído

O assessment excluiu ~20 requisitos de refatoração interna (tokens, os 9 componentes do kit, ritmo, ícones, movimento) por não terem narrativa de usuário.

A) **Manter excluídos, com uma nota de rastreabilidade em `stories-ui-ux.md` apontando para os requisitos e o plano** ✅ **(Recomendado)**

B) Criar uma história técnica guarda-chuva ("Como desenvolvedor, quero um sistema de design consistente…") cobrindo todo o excluído

C) Criar histórias individuais para tudo, mesmo sem narrativa de usuário

X) Other (please describe after [Answer]: tag below)

> **Recomendo A.** "Como desenvolvedor, quero…" (B) é um antipadrão conhecido: transforma tarefa técnica em história para satisfazer processo, e o critério de aceite acaba sendo "o código foi escrito". Esses 20 requisitos já têm rastreabilidade real — RF-UI numerado, item do plano com `arquivo:linha`, e fase atribuída. A nota de rastreabilidade preserva a ligação sem fabricar narrativa.
>
> C é o cenário que o Step 11 do estágio adverte explicitamente contra.

[Answer]: A

---

## Question 7 — Critério de "pronto" para a conferência visual

A Questão 13 do estágio anterior estabeleceu conferência em tela ao fim de cada fase. Como as histórias devem sustentar isso?

A) **Cada história carrega um bloco "Verificação em tela" com os passos concretos a executar no navegador** ✅ **(Recomendado)**

B) A conferência fica fora das histórias, como atividade separada por fase

C) A conferência é coberta apenas pelos testes e2e automatizados

X) Other (please describe after [Answer]: tag below)

> **Recomendo A.** Sem isso, "conferir a Fase 1" é uma instrução vaga que na prática vira uma olhada rápida na home. Com passos por história — *abrir `/students`, tabular até a busca, confirmar que o anel de foco aparece e não fica sob o header* — a conferência tem cobertura verificável e você sabe exatamente o que aprovou.
>
> C não substitui: teste automatizado não julga hierarquia visual, peso tipográfico nem se o card se destaca do fundo. Foi justamente por isso que a Questão 13 existiu.

[Answer]: A

---

# Parte B — Checklist de execução (Parte 2)

Executado somente após aprovação deste plano.

## B.1 — Preparação

- [x] Carregar `requirements-ui-ux-redesign.md` e extrair os requisitos do escopo aprovado no assessment
- [x] Carregar `personas.md` do ciclo original para garantir consistência de tom e estrutura
- [x] Carregar `stories.md` do ciclo original e mapear quais histórias US-01 a US-20 cada história nova afeta
- [x] Confirmar a abordagem de quebra decidida na Questão 3 e a regra de decisão do híbrido

## B.2 — Personas

- [x] Gerar `aidlc-docs/inception/user-stories/personas-ui-ux.md`
- [x] Criar a persona nova conforme decidido na Questão 2, construída apenas sobre contexto verificável
- [x] Referenciar P-01, P-02 e P-03 sem redefini-las nem alterá-las
- [x] Registrar explicitamente o que **não** se sabe sobre a persona nova, em vez de preencher com suposição

## B.3 — Histórias

- [x] Gerar `aidlc-docs/inception/user-stories/stories-ui-ux.md`
- [x] Aplicar a numeração decidida na Questão 1
- [x] Aplicar a granularidade decidida na Questão 5
- [x] Escrever cada história no formato "Como [persona], quero [ação], para [valor]"
- [x] Escrever os critérios de aceite no formato decidido na Questão 4, com valor mensurável no `Then` sempre que houver número
- [x] Adicionar o bloco de verificação em tela conforme decidido na Questão 7
- [x] Adicionar a nota de rastreabilidade do escopo excluído conforme decidido na Questão 6

## B.4 — Conformidade INVEST

- [x] **Independent** — verificar que nenhuma história depende de outra para ter valor; declarar as dependências de *ordem de execução* separadamente, sem confundi-las com dependência de valor
- [x] **Negotiable** — nenhuma história prescreve implementação; nomes de componente ficam nos requisitos, não nas histórias
- [x] **Valuable** — cada história articula valor para uma persona nomeada. Se não articular, ela pertence ao escopo excluído
- [x] **Estimable** — cada história tem escopo delimitado o bastante para estimar
- [x] **Small** — nenhuma história atravessa mais de uma fase do plano de 28 itens
- [x] **Testable** — todo critério de aceite é verificável por navegador, por grep ou por medição

## B.5 — Rastreabilidade e verificação

- [x] Mapear cada história aos seus RF-UI / RNF-UI de origem
- [x] Mapear cada história aos itens do plano de 28 que a implementam
- [x] Mapear cada história à persona correspondente
- [x] Verificar que **todo** requisito do escopo aprovado no assessment está coberto por ao menos uma história
- [x] Verificar que nenhuma história cobre requisito do escopo **excluído**
- [x] Verificar que nenhuma história contradiz US-01 a US-20 ou os requisitos de preservação RNF-UI-19 a 24
- [x] Validar sintaxe e formatação conforme `common/content-validation.md` antes de escrever os arquivos

## B.6 — Encerramento

- [x] Marcar cada item deste checklist como `[x]` na mesma interação em que for concluído
- [x] Atualizar `aidlc-state.md` — User Stories do ciclo 2
- [x] Registrar em `audit.md`
- [x] Apresentar a mensagem de conclusão padronizada e aguardar aprovação explícita

---

## Nota sobre nomenclatura

Arquivos deste ciclo usam sufixo `-ui-ux` para não sobrescrever `stories.md`, `personas.md` e `story-generation-plan.md` do ciclo original, conforme a convenção registrada em `aidlc-state.md`.
