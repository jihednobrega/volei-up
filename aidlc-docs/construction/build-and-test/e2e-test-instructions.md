# Instruções de Teste Ponta a Ponta

**Situação**: ⏳ **Não executados.** Exigem banco e navegador (DT-04).

Ferramenta: Playwright, configurado em `playwright.config.ts`. O projeto padrão é **celular**
(Pixel 7), não desktop — é o dispositivo real de uso (NFR-46).

---

## Preparar

```bash
pnpm exec playwright install --with-deps chromium
export E2E_BASE_URL=http://localhost:3000     # ou a URL de homologação
pnpm test:e2e
```

Sem `E2E_BASE_URL`, o Playwright sobe o próprio servidor com `pnpm build && pnpm start`.

---

## Cenários, por criticidade

### E-01 — A lista da aula do dia ⚠️ crítico

*A urgência número um do cliente.*

```gherkin
Dado um professor com a turma Intermediária, que treina terça e quinta
E Joãozinho matriculado só na terça
E Maria matriculada nos dois dias
Quando o professor entra e abre a lista de terça
Então vê Joãozinho e Maria
Quando abre a lista de quinta
Então vê apenas Maria
E não vê valor, telefone nem CPF em lugar nenhum da tela
```

**Verificar também**: do login à lista, **no máximo três toques**.

### E-02 — Lançamento de pagamento ⚠️ crítico

```gherkin
Dado o dono na tela inicial, no celular
Quando toca em "Lançar pagamento"
E digita parte do nome do aluno e toca nele
E toca em "Confirmar"
Então o pagamento é registrado em três toques
E o mês sugerido é o mais antigo em aberto
```

### E-03 — Aviso de cobrança ⚠️ crítico

```gherkin
Dado um aluno menor de idade com responsável cadastrado
Quando o dono toca em "Avisar" no vencimento do dia
Então vê a mensagem e o nome do RESPONSÁVEL antes de abrir
E o link aponta para o telefone do responsável

Dado um aluno maior de idade COM responsável cadastrado
Quando o dono toca em "Avisar"
Então o destinatário continua sendo o responsável
```

⚠️ O segundo cenário é o que verifica a **D-27** ponta a ponta. É a decisão cuja falha manda
cobrança para a pessoa errada.

### E-04 — O professor não alcança o que não deve

```gherkin
Dado um professor autenticado
Quando tenta abrir /students, /reports, /expenses, /payments/new ou /users
Então recebe acesso negado em todas
Quando tenta abrir a lista de uma turma de outro professor
Então recebe página inexistente, NÃO uma lista vazia
```

### E-05 — Falha de entrada é indistinguível

```gherkin
Quando tento entrar com e-mail inexistente
E tento entrar com e-mail válido e senha errada
Então as duas mensagens são idênticas
E os dois tempos de resposta são da mesma ordem de grandeza
```

⚠️ O tempo importa tanto quanto a mensagem (D-07). Uma diferença de dezenas de milissegundos vira
oráculo de e-mails cadastrados.

### E-06 — Isento não é cobrado

```gherkin
Dado uma matrícula com valor zero
Quando o dono abre a tela inicial no dia do vencimento dela
Então ela NÃO aparece na lista
Quando consulta a inadimplência
Então ela NÃO aparece
```

### E-07 — Troca obrigatória de senha

```gherkin
Dado um professor recém-cadastrado
Quando entra pela primeira vez
Então é levado à troca de senha
E não alcança nenhuma outra tela antes de trocar
```

### E-08 — Alvo de toque e contraste

Verificação automatizada em todas as telas:

- Todo controle interativo tem ao menos 44px (NFR-47)
- Nenhum par de cores reprova em AA
- Nenhuma tela rola horizontalmente em 360px de largura

---

## Ordem de execução recomendada

E-01 e E-03 primeiro. São as duas que, se falharem, invalidam a entrega — a lista da aula é o que
o cliente pediu, e o aviso é o que fala com terceiros.
