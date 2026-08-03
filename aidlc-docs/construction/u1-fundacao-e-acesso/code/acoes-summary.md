# Resumo da Camada de Ações — U1

**Estágio**: CONSTRUCTION — Code Generation, Steps 9 a 11
**Gerado em**: 2026-07-31T19:04:51Z

---

## Arquivos

| Arquivo | Conteúdo |
| ------- | -------- |
| `src/lib/auth.ts` | Auth.js, 3 guardas, `BranchScope` |
| `src/middleware.ts` | Camada 1 da defesa em profundidade |
| `src/lib/schemas/auth.ts` · `user.ts` · `branch.ts` | Validação Zod |
| `src/lib/actions/auth.ts` | 3 ações |
| `src/lib/actions/users.ts` | 6 ações |
| `src/lib/actions/branches.ts` | 7 ações |
| `src/lib/infra/*` | 6 componentes lógicos |
| `src/app/api/cron/alerts/route.ts` | Rotina agendada (SECURITY-14) |

---

## Defesa em profundidade (PS-01)

| Camada | Onde | Protege |
| ------ | ---- | ------- |
| 1 | `middleware.ts` | Navegação |
| 2 | Guardas dentro de cada ação | A operação |
| 3 | Projeção da consulta | O dado, na origem |

O middleware é a camada **mais fraca**, e isso está escrito no próprio arquivo: ele não enxerga
o banco, trabalha com o conteúdo do token e é contornável por qualquer chamada que não passe
por navegação. Sem esse registro, alguém poderia concluir que ele basta e relaxar as guardas —
exatamente o que a RN-22 impede.

---

## Decisões registradas no código

**Verificação artificial de hash quando o usuário não existe.** Sem ela, "não achei o usuário"
responde em microssegundos e "achei mas a senha está errada" leva dezenas de milissegundos
verificando o argon2. Essa diferença de tempo é um oráculo de e-mails válidos — a mensagem
idêntica da RN-09 não bastaria sozinha.

**`buildScope` é privada.** É o único ponto do sistema que produz um `BranchScope`, e não é
exportada. Exportá-la anularia a garantia estrutural do INV-08: qualquer consulta poderia
fabricar o próprio escopo.

**A regra do último dono ativo vive na ação, não no banco.** Depende de contagem, e o banco não
expressa "ao menos um registro com estas características deve permanecer". Sem ela, o dono
poderia desativar a si próprio e perder o acesso de forma irreversível.

**O dono não redefine senha de outro dono.** Seria escalonamento lateral de privilégio entre
contas de mesmo nível.

**E-mail duplicado no cadastro recebe mensagem específica** — ao contrário do login, onde a
mensagem é genérica. A distinção é deliberada: quem cadastra é o dono autenticado, não um
visitante anônimo. Esconder a razão só o faria tentar de novo sem entender.

**A rota de alertas nega quando o segredo não está configurado.** O contrário deixaria a rota
aberta justamente no ambiente onde alguém esqueceu de configurá-la.

**O alerta vai para o desenvolvedor, não para o cliente.** O dono da escola não sabe o que
fazer com "12 falhas de autenticação na última hora", e alerta que o destinatário não interpreta
é ruído — que treina as pessoas a ignorarem alertas, inclusive os que importam.

---

## Testes

| Arquivo | Exemplos | Propriedades |
| ------- | -------: | -----------: |
| `schemas/schemas.test.ts` | 14 | 4 |
| `infra/log.test.ts` | 4 | 4 |
| `infra/error.test.ts` | 9 | — |
| `infra/retry.test.ts` | 7 | — |
| `infra/alerts.test.ts` | 9 | 4 |

### Um teste que protege uma decisão, não um comportamento

`retry.test.ts` verifica que o módulo exporta **exatamente** `retryRead`. Se alguém acrescentar
`retry` ou `retryWrite` para "completar o módulo", o teste falha e a decisão volta à discussão,
em vez de passar despercebida numa revisão.

### O que **não** está coberto, e por quê

| Item | Motivo |
| ---- | ------ |
| Autorização no nível da ação (NFR-37) | Requer sessão real e banco |
| Escopo de filial no nível da ação (NFR-38) | Requer banco com mais de uma filial |
| Indistinguibilidade das falhas de autenticação | Requer banco |
| Atraso progressivo ponta a ponta | Requer banco |

Simular `next-auth`, `next/headers` e `next/cache` produziria testes que verificam a simulação,
não o sistema — cobertura de fachada.

A **lógica de decisão** por trás desses quatro já está coberta na camada de domínio, que é
pura: `progressiveDelayMs`, `isOriginRateLimited`, `canAccessBranch` e `resolveActiveBranch`
têm propriedades verificadas. O que falta é a integração, e ela pertence à fase de Build and
Test.
