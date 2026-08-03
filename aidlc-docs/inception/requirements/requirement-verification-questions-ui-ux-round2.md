# Requirements Verification Questions — Ciclo UI/UX (rodada 2)

**Estágio**: INCEPTION — Requirements Analysis (ciclo de redesign de UI/UX)
**Gerado em**: 2026-08-03T20:50:00Z
**Motivo**: Questão 9 da rodada 1 = **B** (revisar a configuração de extensões para este ciclo)

Desta vez **cada questão traz a opção recomendada e a justificativa**. A rodada 1 não trouxe, e isso foi uma falha de apresentação.

---

# Parte 1 — Opt-in das extensões (obrigatório pela Questão 9 = B)

## Question 10 — Security Baseline

Devem as regras da extensão de segurança ser aplicadas neste ciclo?

A) **Sim — todas as regras SECURITY como restrições bloqueantes** ✅ **(Recomendado)**

B) Não — pular todas as regras SECURITY (adequado a PoCs, protótipos e projetos experimentais)

X) Other (please describe after [Answer]: tag below)

> **Recomendo A**, e com convicção maior do que "por precaução". Este ciclo tem duas interações reais com a superfície de segurança do produto:
>
> 1. **A fonte (Questão 1 = A)**. O CSP é aplicado por middleware com nonce por requisição e `'strict-dynamic'`, conforme D-33/D-34 no audit trail. Introduzir `next/font` mexe em `style-src` e `font-src`. Foi exatamente uma interação assim entre CSP e detalhe de framework que deixou **a aplicação inteira não-interativa** em 2026-08-03 — todo botão, todo formulário, em toda tela — e só um teste de navegador real pegou.
> 2. **A Fase 2 reescreve markup em ~70 pontos**, incluindo os componentes de erro. Regra de segurança sobre renderização de conteúdo não confiável continua aplicável.
>
> As demais regras SECURITY (autenticação, autorização, dados pessoais) serão marcadas **N/A** com justificativa por estágio, já que não há lógica de domínio nova. N/A não é achado bloqueante.

[Answer]: A

---

## Question 11 — Property-Based Testing

Devem as regras de teste baseado em propriedades ser aplicadas neste ciclo?

A) Sim — todas as regras PBT como restrições bloqueantes

B) Parcial — apenas para funções puras e round-trips de serialização *(é a configuração atual, do ciclo original)*

C) **Não — pular as regras PBT neste ciclo** ✅ **(Recomendado)**

X) Other (please describe after [Answer]: tag below)

> **Recomendo C**, com uma condição explícita: **isto não remove nenhum teste existente**. Os 43 + 32 property tests de domínio das units U1–U4 continuam no lugar, verdes e obrigatórios — o que muda é não *exigir novas* propriedades para o trabalho deste ciclo.
>
> O motivo é que este ciclo não cria lógica de negócio. O único componente que chega perto é o `<Money>` (item 1.8), e ele **encapsula** `formatBRL` de `@/lib/domain/money`, que já tem cobertura de propriedades. Escrever propriedades sobre "este componente aplica a classe tabular-nums" seria cerimônia, não verificação.
>
> O próprio texto do opt-in da extensão diz que a opção C é adequada a "UI-only projects" — é literalmente este caso.
>
> Se preferir manter B (a configuração atual) o custo é baixo e a decisão é defensável; só não traz ganho real aqui.

[Answer]: C

---

## Question 12 — Resiliency Baseline

Deve o resiliency baseline ser aplicado neste ciclo?

A) Sim — aplicar como diretriz de design para tolerância a falha, alta disponibilidade, observabilidade e recuperação

B) **Não — pular o resiliency baseline** ✅ **(Recomendado)**

X) Other (please describe after [Answer]: tag below)

> **Recomendo B**, mantendo a decisão do ciclo original. Este ciclo não toca em infraestrutura, deploy, banco, integração externa ou tratamento de falha de rede. Nenhuma das 15 áreas de prática da extensão tem alvo aqui.
>
> Ressalva honesta: há **um** item que arranha o tema — o `loading.tsx` (3.1), que trata da percepção durante uma consulta lenta. Mas isso é resposta de UI a latência, não postura de resiliência do sistema; ativar a extensão inteira por causa dele seria desproporcional.

[Answer]: B

---

# Parte 2 — Revisão de uma resposta da rodada 1

## Question 13 — Verificação visual (revisita a Questão 8)

Você respondeu **C** — confiar integralmente na verificação estática, sem nenhuma conferência em tela. Como a rodada 1 não trazia recomendação, quero registrar a minha e devolver a decisão a você.

A) **Subir a aplicação e conferir visualmente ao fim de cada fase**, antes do gate ✅ **(Recomendado)**

B) Confiar na verificação estática durante a execução e conferir em tela **somente ao final**

C) Confiar na verificação estática integralmente — sem conferência visual *(sua resposta na rodada 1)*

X) Other (please describe after [Answer]: tag below)

> **Recomendo A, e esta é a única divergência real que tenho das suas respostas.** Três razões concretas, não conservadorismo genérico:
>
> 1. **A auditoria é estática e já sabemos que erra.** O próprio relatório declara que a deformação do checkbox (20×44px), os saltos de layout de ~280px e as alturas de linha foram *derivados da cascata do Tailwind v4*, não observados. O agente também errou a contagem de componentes. Corrigir com base em premissa não confirmada pode gerar trabalho errado.
> 2. **A verificação estática deste projeto já falhou exatamente nesta classe de defeito.** Conforme o audit trail, em 2026-08-03 `tsc` passou, os 582 testes passaram, `next build` compilou e `curl` autenticou — e **a aplicação estava inteiramente não-interativa** por bloqueio de CSP. Nenhuma verificação estática viu. Só o navegador real.
> 3. **O custo é baixo e a infra já existe.** Playwright já está configurado (`playwright.config.ts`, `pnpm test:e2e`) e há 3 testes de navegador rodando. Não é montar aparato novo — é usar o que está lá.
>
> Mudanças puramente visuais são, por definição, aquilo que teste automatizado menos enxerga. Se preferir manter C para ganhar velocidade, sigo sem reabrir o assunto — mas quero que a escolha seja informada.

[Answer]: A

---

## Recomendações das respostas já dadas na rodada 1

Para fechar a lacuna de apresentação, o que eu teria recomendado em cada uma. **Nenhuma exige ação sua** — sete das oito coincidem com o que você escolheu.

| Q | Sua resposta | Eu recomendaria | Por quê |
|---|---|---|---|
| 1 — Fonte | A (Archivo) | **A** ✅ | Encerra I-05, self-hosted sem requisição externa, e o eixo Expanded dá caráter atlético sem uma segunda família |
| 2 — Neutros | A (autorizo) | **A** ✅ | É a causa raiz do achatamento; não toca em cor de marca, e sem isso a Fase 1 perde metade do efeito |
| 3 — Breakpoint | A (ambos) | **A** ✅ | Mobile fica intacto nos dois casos, e é o maior ganho para quem usa o sistema o dia inteiro |
| 4 — Confirmação | A (6 fluxos) | **B** ⚠️ | Só divergência menor: o pagamento é o caso grave (redireciona sem sinal de gravação). Nos outros 5 o modal fecha *na frente do dado atualizado*, o que já é confirmação implícita. **A também é defensável** — dá consistência, ao custo de mais ruído. Sigo com A |
| 5 — Ícones | A (8 fechados) | **A** ✅ | Resolve a dependência morta e reduz carga de leitura em tela densa, sem virar decoração |
| 6 — Escopo | A (4 fases) | **A** ✅ | O grafo de dependências foi feito para execução completa; parar na Fase 2 deixa o kit novo sem as telas que o exercitam |
| 7 — Testes | A (ajustar e listar) | **A** ✅ | C (aprovar teste a teste) travaria a Fase 2 em dezenas de idas e voltas sem ganho proporcional |
| 9 — Extensões | B (revisar) | **B** ✅ | Um ciclo de UI é materialmente diferente do ciclo que decidiu a configuração original |

---

## Nota

Este arquivo usa sufixo `-round2` para não sobrescrever a rodada 1. A tabela acima é registro de recomendação, não pergunta — apenas as Questões 10 a 13 precisam de `[Answer]:`.
