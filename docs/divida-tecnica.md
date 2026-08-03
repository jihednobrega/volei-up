# Dívida Técnica

Itens conhecidos, medidos e adiados **por decisão**, não por esquecimento.

Cada um tem tamanho, motivo do adiamento e o que acontece se ficar sem pagar.

Última medição: **03/08/2026**, ao fim da construção das quatro unidades.

| Item | Situação |
| ---- | -------- |
| DT-01 — camada de ações sem teste | 🔴 **Cresceu** — 9 ações da U4 se somaram |
| DT-02 — componentes sem teste | 🟡 Estável |
| DT-03 — portão de cobertura vermelho | 🟡 Estável — 37,3% contra meta de 70% |
| DT-04 — nada validado contra banco | 🟡 Estável — resolve no Build and Test |

---

## DT-01 — A camada de ações não tem teste algum ⚠️

**Situação**: `src/lib/actions/` está em **0% de cobertura**. São 10 arquivos e cerca de 54 ações,
das quatro unidades.

⚠️ **A U4 piorou o quadro.** As nove ações que ela acrescentou carregam mais orquestração que as
anteriores: ordem de filtros em `duesTodayAction`, atribuição de período em `periodReportAction`,
resolução de destinatário em `billingLinkAction`. A regra está coberta no domínio; a decisão de
**quando e em que ordem** aplicá-la, não.

E uma delas monta a mensagem que chega à família de um aluno.

**Por que importa mais do que parece**

O domínio está em 100% e é puro — ele calcula certo quando chamado. Mas quem decide **se** a
regra roda, **em que ordem** e **o que fazer com o resultado** é a ação:

| O que só existe na ação | Exemplo |
| ----------------------- | ------- |
| Ordem das verificações | Impedir antes de avisar, em `recordPaymentAction` |
| Conversão da entrada | `parseCents` antes do schema |
| Autorização | `requireOwner` em cada operação |
| Escopo de filial | O `BranchScope` que chega ao repositório |
| Auditoria | Gravar autor, alvo e valores |

**O defeito que isso já deixou passar**: `enrollStudentAction` e `changeEnrollmentAmountAction`
passavam texto brasileiro direto ao schema. `Number("180,00")` é `NaN`, e **a matrícula falhava
sempre que o valor tivesse centavos** — ou seja, sempre. Ficou assim de julho até a primeira
execução de testes, em 01/08.

Um teste de ação com Prisma interceptado teria pego no primeiro dia.

**Tamanho estimado**: meio a um dia. O padrão já existe no projeto —
`src/lib/db/finance-contract.test.ts` intercepta o argumento enviado ao Prisma, e as ações se
testam do mesmo jeito, com `requireOwner` e os repositórios simulados.

**Prioridade**: alta. É a maior lacuna de risco do projeto hoje.

**Adiado em**: 01/08/2026, por decisão do desenvolvedor, para não interromper a sequência de
unidades.

---

## DT-02 — Nove componentes sem teste

**Situação**: `src/components/app/` está em 32%.

Sem teste algum: `UserManagement`, `BranchManagement`, `ChangePasswordForm`, `SignInForm`,
`ClassManagement`, `ClassDetailView`, `StudentManagement`, `ExpenseManagement`, `OwnerPanel`,
`AppHeader`, `TeacherPanel`, `SignOutButton`.

**Prioridade**: média para os quatro primeiros da lista, que têm lógica de estado e diálogos de
confirmação. **Baixa** para `OwnerPanel`, `AppHeader` e `SignOutButton`, que são marcação quase
pura — testá-los produziria número, não confiança.

**Tamanho estimado**: um dia para os de lógica.

---

## DT-03 — O portão de cobertura da integração contínua está vermelho

**Situação**: `.github/workflows/ci.yml` executa `pnpm test:coverage`, que falha porque a
cobertura global (35,6%) está abaixo do limite de 70% da NFR-34.

**O que continua verde**: `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm audit:deps`. O
comando `pnpm verify` **não** inclui cobertura, então ele passa — só o CI reprova.

**O que NÃO foi feito, e por quê**

Baixar o limite ou excluir diretórios deixaria o portão verde sem mudar nada da realidade. Um
limite que ninguém atinge e um portão sempre vermelho têm o mesmo destino: as pessoas aprendem a
ignorar os dois.

Como a dívida está nomeada e medida aqui, o vermelho tem explicação — e some quando a DT-01 e a
DT-02 forem pagas.

**Consequência enquanto durar**: nenhuma implantação é bloqueada, porque o fluxo não tem etapa de
implantação. O efeito é sobre revisão de código: o resultado do CI deixa de ser um sinal
confiável até isso ser resolvido.

---

## DT-04 — Nada foi validado contra banco real

**Situação**: não existe `prisma/migrations/`, e nenhum teste tocou um banco.

**Adiado por dependência, não por decisão**: exige banco provisionado. Está previsto no estágio
**Build and Test**.

**O que só aparece lá**:

- Migrações versionadas das três unidades
- Comportamento dos índices sob dados reais
- Cenários de erro das ações que dependem de estado
- Os fluxos ponta a ponta do Playwright, incluindo os três toques da US-14

---

## Como usar este arquivo

Ao pagar um item, remova-o daqui e registre a decisão em `docs/decisoes.md` se ela mudou algo
estrutural.

Ao adiar um item novo, escreva **o tamanho e a consequência**. Dívida sem tamanho vira
desculpa; consequência sem nome vira surpresa.
