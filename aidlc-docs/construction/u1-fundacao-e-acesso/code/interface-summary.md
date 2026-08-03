# Resumo da Camada de Interface — U1

**Estágio**: CONSTRUCTION — Code Generation, Steps 13 e 14
**Gerado em**: 2026-07-31T19:04:51Z

---

## Rotas

| Rota | Acesso | Histórias |
| ---- | ------ | --------- |
| `/login` | **Pública** — a única do sistema | US-01 |
| `/change-password` | Autenticada | US-01 |
| `/` | Autenticada, conteúdo por papel | US-19 |
| `/users` | `OWNER` | US-02 |
| `/branches` | `OWNER` | US-21 |
| `/api/cron/alerts` | Segredo compartilhado | SECURITY-14 |

## Componentes

**Primitivos** — `Button`, `Field`, `EmptyState`, `Modal`
**Aplicação** — `SignInForm`, `ChangePasswordForm`, `SignOutButton`, `AppHeader`,
`RoleNavigation`, `BranchSelector`, `OwnerPanel`, `TeacherPanel`, `UserManagement`,
`BranchManagement`

---

## Decisões registradas no código

**A variante `accent` do botão fixa texto marinho sobre coral.** O cálculo está comentado no
componente: 5,5:1 aprovado em AA, contra 2,8:1 se fosse branco. O erro deixou de depender de
alguém lembrar da tabela de contraste.

**O `BranchSelector` não é renderizado com uma única filial** — não escondido por CSS, não
desabilitado. Tem barreira dupla: a decisão vem do servidor e o componente também verifica.

**O `RoleNavigation` declara no próprio arquivo que não é controle de acesso.** Sem esse
registro, alguém poderia tratar a navegação como fronteira de segurança e relaxar as guardas.

**O `TeacherPanel` recebe apenas `TeacherClassView`.** Não teria como exibir telefone nem valor
— o dado não chega até ele. A proteção não depende do componente se comportar bem.

**Modal usa `<dialog>` nativo**, que entrega prisão de foco e Escape sem implementação própria.
Reimplementar isso à mão é a origem mais comum de armadilhas de foco.

**A troca obrigatória de senha não tem botão de voltar.** Só "sair" — oferecer saída anularia a
RN-07.

**O zoom não foi bloqueado.** Impedir ampliação é falha de acessibilidade comum em aplicações
mobile-first, e o usuário pode ter baixa visão.

**Gerenciar unidades e alternar entre elas são telas distintas.** `/branches` existe mesmo com
uma filial — é onde a segunda é cadastrada. O seletor no cabeçalho é que só aparece com duas.

---

## Testes

| Arquivo | Exemplos |
| ------- | -------: |
| `BranchSelector.test.tsx` | 6 |
| `RoleNavigation.test.tsx` | 4 |
| `Field.test.tsx` | 7 |

**End-to-end**: `tests/e2e/u1-access.spec.ts`, 12 cenários. Executados na fase de Build and
Test, com banco e massa de teste.

### Dois testes que travam regras contra mudanças bem-intencionadas

O cenário **"a mensagem de erro é idêntica para e-mail inexistente e senha errada"** compara os
dois textos. Se alguém diferenciar a mensagem para ser mais útil, o teste falha — protegendo a
RN-09 de uma melhoria que reabriria o oráculo de e-mails válidos.

O teste do **`BranchSelector`** verifica ausência do DOM. Se alguém trocar `return null` por uma
classe CSS, o teste falha — porque elemento escondido continua sendo lido por leitor de tela e
alcançável por teclado.

---

## Acessibilidade aplicada

| Requisito | Como |
| --------- | ---- |
| Alvo de toque de 44px | `min-h-touch` no `Button`, `Field` e itens de lista; verificado por `boundingBox` no end-to-end |
| Rótulo visível | Elemento próprio no `Field`, nunca `placeholder` |
| Erro anunciado | `role="alert"` e `aria-describedby` vinculando erro ao campo |
| Contraste AA | Pares fixados nos tokens; coral nunca sobre branco |
| Foco visível | Anel de 3px em `:focus-visible`, nunca removido |
| Idioma | `lang="pt-BR"` no layout raiz |
| Movimento reduzido | `prefers-reduced-motion` respeitado |
| Sem rolagem horizontal | Verificado no end-to-end |

O rótulo visível e o contraste elevado não são formalidade: o contexto real é alguém de pé, na
quadra, com sol na tela.
