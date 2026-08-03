# User Stories Assessment — Ciclo UI/UX

**Estágio**: INCEPTION — User Stories, Parte 1, Step 1
**Gerado em**: 2026-08-03T21:15:00Z
**Base**: `requirements-ui-ux-redesign.md`, `ui-ux-audit/audit-report.md`

---

## Request Analysis

- **Original Request**: "Preciso que o layout esteja avançado e profissional, sem esquecer de ativar um filtro anti-ia"
- **User Impact**: **Direto** — 14 rotas, todas as telas do produto
- **Complexity Level**: **Medium**
- **Stakeholders**: dono da escola (cliente contratante), administrativo, professores, e — não coberto pelas personas existentes — usuários de teclado e de leitor de tela

---

## Assessment Criteria Met

### High Priority

- [x] **User Experience Changes** — "modificações em fluxos ou interfaces de usuário existentes". O ciclo altera todas as telas; os itens 3.3 e 3.4 mudam a forma de consultar listas no desktop
- [x] **Multi-Persona Systems** — o produto serve dono, administrativo e professor, com necessidades de densidade e contexto de uso divergentes (celular na quadra × monitor no escritório)

### Medium Priority

- [x] **Performance Improvements com benefício visível** — o item 3.1 (`loading.tsx`) é o maior ganho de percepção de velocidade do ciclo, sem tocar no backend
- [x] **Security Enhancements afetando interação** — o item 1.7 (`next/font`) interage com o CSP que já derrubou a interatividade da aplicação inteira uma vez

### Complexity Assessment Factors

- [x] **Scope** — 28 itens, ~35 arquivos, todas as rotas
- [x] **Risk** — R-01 (colisão com CSP) e R-02 (~70 pontos de markup contra 582 testes) têm impacto alto
- [x] **Testing** — a Questão 13 estabeleceu conferência em tela a cada fase; isso **é** teste de aceitação de usuário, e precisa de critério verificável
- [x] **Options** — a Questão 4 já expôs que existem abordagens válidas divergentes (confirmação em 6 fluxos × só no pagamento)

### Não se aplica

- **Ambiguity** — as 13 questões foram respondidas e nenhuma contradição restou
- **Stakeholders múltiplos em negociação** — o cliente é um só

---

## Decision

**Execute User Stories**: **Sim** — em profundidade **standard**, com escopo restrito.

### Reasoning

O critério de alto impacto **User Experience Changes** é atendido de forma inequívoca, o que por si só torna a execução obrigatória segundo as diretrizes do estágio.

A questão real não é *se* executar, e sim *o que* transformar em história. O plano de 28 itens já é uma decomposição executável com rastreabilidade `arquivo:linha`. Reescrever os 28 itens como histórias produziria duplicação sem informação nova — exatamente o que o Step 11 do estágio adverte contra.

**Portanto, o escopo proposto é restrito ao que tem valor de usuário articulável**, e explicitamente exclui o que é refatoração interna.

### Escopo proposto — o que vira história

| Origem | Por que é história |
| ------ | ------------------ |
| **RF-UI-19, 20** (`loading.tsx`, `not-found.tsx`) | Estados ausentes que quebram caminhos ativos hoje. O usuário toca em "Alunos" e a tela congela sem sinal; `notFound()` cai em tela inglesa |
| **RF-UI-21, 22** (confirmação de operação) | Mudança de comportamento funcional. O dono lança pagamento e é redirecionado sem saber se gravou |
| **RF-UI-25, 26, 27** (densidade desktop) | Muda como o administrativo consulta listas o dia inteiro. ~4.000px de rolagem viram ~1.900px |
| **RF-UI-04, 05, 17** (hierarquia de valor monetário) | O número que decide se o mês fechou positivo hoje tem o mesmo peso visual do rótulo ao lado |
| **RNF-UI-01 a 08** (acessibilidade) | Serve uma persona que **não existe** hoje: quem navega por teclado ou leitor de tela |
| **RF-UI-23** (retorno no fluxo de pagamento) | Único caminho de volta do fluxo mais crítico, hoje um link de 14px |

### Escopo excluído — o que não vira história

Refatoração interna sem valor de usuário articulável, já coberta pelo plano da auditoria:

- RF-UI-01 a 03, 06 a 09 — tokens de design, escala, elevação
- RF-UI-10 a 16, 18 — os 9 componentes do kit
- RF-UI-24, 28 a 33 — convenção de hover, ritmo vertical, ícones, movimento

Estes permanecem rastreados pelos requisitos e pelo plano de 28 itens, e serão executados normalmente. Apenas não ganham narrativa de usuário, porque não têm uma.

---

## Expected Outcomes

1. **Uma persona nova e necessária.** As três personas existentes (dono, administrativo, professor) descrevem contexto de negócio. Nenhuma cobre a dimensão de acessibilidade, e este ciclo tem 8 requisitos bloqueantes nessa frente, 2 deles WCAG nível A. Sem persona, esses requisitos ficam sem dono e viram checklist.
2. **Critério de aceite testável para a conferência visual.** A Questão 13 estabeleceu verificação em tela a cada fase. Sem histórias, "conferir se ficou bom" é subjetivo. Com critério de aceite, é verificável.
3. **Separação explícita entre mudança de comportamento e mudança de aparência.** O item 3.6 não é visual — altera o que o sistema faz após uma operação. Tratá-lo como história força que essa diferença fique registrada e aprovada, em vez de entrar junto com o resto do redesign.
4. **Base para os testes e2e.** O Playwright já existe. Critérios de aceite de história convertem-se diretamente em asserção de navegador, que é a única verificação que pega esta classe de defeito.
