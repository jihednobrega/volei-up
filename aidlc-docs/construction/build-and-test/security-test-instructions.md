# Instruções de Teste de Segurança

**Situação**: 🟡 **Parcialmente executado.** A auditoria de dependências roda; o resto exige
ambiente.

---

## O que já roda

```bash
pnpm audit:deps        # falha em vulnerabilidade alta ou crítica
pnpm sbom              # inventário de dependências (SECURITY-09)
```

Ambos fazem parte do `pnpm verify` e do portão de integração contínua.

---

## Verificações estruturais já cobertas por teste

Estas não precisam de ambiente — são verificadas na suíte unitária, e falham no portão de
integração contínua se alguém as desfizer.

| Verificação | Onde | Regra |
| ----------- | ---- | ----- |
| Projeção do professor limitada a `id` e `name` | `teacher/query-contract.test.ts` | INV-06 |
| Nenhuma consulta de cobrança no módulo do professor | `billing-contract.test.ts` | INV-06 |
| Telefone sai do banco em um único lugar | `billing-contract.test.ts` | LGPD |
| Escopo de filial em toda consulta | `finance-contract.test.ts` | INV-08 |
| Auditoria filtra por lista de permissão | `audit.test.ts` | RN-33, RN-34 |
| Falha de entrada indistinguível | `auth` e `throttle` | RN-09, RN-10 |
| `PrismaClient` só em `src/lib/db/` | ESLint | Arquitetura |

---

## O que ainda precisa de ambiente

### S-01 — Autorização real, não só de navegação ⚠️

O middleware é a camada **mais fraca**, de propósito (D-10). Este teste verifica as outras duas.

| Passo | Ação |
| ----- | ---- |
| Preparar | Sessão de professor válida |
| Executar | Chamar as ações de servidor do dono **diretamente**, sem passar por navegação |
| Esperado | Todas negam |

⚠️ É o teste que prova que o middleware não é a única defesa. Se alguma ação responder, a
proteção é só de tela.

### S-02 — Isolamento entre filiais por identificador direto

| Passo | Ação |
| ----- | ---- |
| Executar | Toda operação com identificador de registro de outra filial |
| Esperado | "Não encontrado" — nunca o registro, nunca mensagem diferente de inexistente |

A mensagem precisa ser **a mesma** para "de outra filial" e "não existe". Diferenciá-las revelaria
que o registro existe em outro lugar.

### S-03 — Rate limiting

| Passo | Ação |
| ----- | ---- |
| Executar | Tentativas repetidas de entrada, por conta e por origem |
| Esperado | Atraso progressivo e bloqueio conforme RN-12 |

### S-04 — Auditoria sob dados reais ⚠️

| Passo | Ação |
| ----- | ---- |
| Executar | Uma operação de cada tipo, com dados reais preenchidos |
| Verificar | **Nenhum** registro contém senha, hash, CPF, telefone ou segredo de MFA |

O teste unitário verifica a lista de permissão. Este verifica o **resultado**, com dados que
existem de verdade.

### S-05 — Cabeçalhos de segurança

| Passo | Ação |
| ----- | ---- |
| Executar | Requisição a qualquer rota em homologação |
| Verificar | Cabeçalhos definidos em `next.config.ts` presentes na resposta |

---

## Fora de escopo

| Item | Motivo |
| ---- | ------ |
| Teste de invasão | Não contratado; sistema interno de duas pessoas |
| Varredura dinâmica | Idem |

Registrado para que a ausência seja **decisão**, não esquecimento.

---

## ⚠️ Um ponto de atenção da U4

`billingLinkAction` monta uma URL contendo **nome do aluno e valor**, que abre no WhatsApp.

A URL é montada no servidor e não fica no HTML da lista. Mas ela vai para o histórico do
navegador do dono ao ser aberta — comportamento inerente ao `wa.me`, não evitável, e aceitável
porque o aparelho é dele.

Registrado para não ser descoberto como surpresa numa revisão de privacidade.
