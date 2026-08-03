# Execução dos Testes Unitários

**Última execução real**: 2026-08-03 — ✅ **582 testes, 39 arquivos, 0 falhas**

---

## Executar

```bash
pnpm test              # execução única
pnpm test:watch        # durante o desenvolvimento
pnpm test:coverage     # com relatório de cobertura
```

---

## Resultado esperado

```
 Test Files  39 passed (39)
      Tests  582 passed (582)
```

### Cobertura

| Área | Atual | Meta | Situação |
| ---- | ----: | ---: | -------- |
| `src/lib/domain` | **100%** | 100% | ✅ NFR-35 |
| `src/components/ui` | 100% | — | ✅ |
| `src/components/app` | ~35% | — | 🟡 DT-02 |
| `src/lib/actions` | **0%** | — | 🔴 **DT-01** |
| **Global** | **37,3%** | 70% | 🔴 **DT-03** |

⚠️ **`pnpm test:coverage` falha hoje**, e o motivo está registrado em
`docs/divida-tecnica.md`. Não é regressão: é dívida conhecida, medida e adiada por decisão.

O comando `pnpm test` passa. O `pnpm verify` também — ele não inclui cobertura.

---

## Onde estão os testes

| Tipo | Localização | Quantidade aproximada |
| ---- | ----------- | --------------------: |
| Domínio | `src/lib/domain/*.test.ts` | 300 |
| Contrato de consulta | `src/lib/db/*.test.ts` | 60 |
| Schemas | `src/lib/schemas/*.test.ts` | 90 |
| Componentes | `src/components/**/*.test.tsx` | 130 |

---

## Testes de propriedade

O projeto usa `fast-check` com geradores de domínio (PBT-07). Eles ficam em
`src/lib/domain/generators.ts` e **não entram no cálculo de cobertura** — são utilitário de
teste.

Em falha, a semente e o contraexemplo mínimo aparecem na saída:

```
{ seed: -1937047904, path: "7", endOnFailure: true }
Counterexample: [{"year":2026,"month":2}]
```

Para reproduzir, fixe a semente na chamada `fc.assert`.

---

## ⚠️ Testes que protegem decisões, não comportamento

Alguns testes falham de propósito quando alguém "melhora" o código. Antes de alterá-los, leia o
comentário do arquivo — a decisão que eles travam está explicada ali, e provavelmente em
`docs/decisoes.md`.

| Teste | Decisão travada |
| ----- | --------------- |
| `retry.test.ts` | O módulo exporta apenas `retryRead` (D-05) |
| `WeekdayPicker.test.tsx` | Dia fora da turma não está no DOM (D-16) |
| `EnrollmentModal.test.tsx` | Conflito de horário avisa, não bloqueia (D-17) |
| `finance-contract.test.ts` | `cutoff.ts` só lê; `payments.ts` não exclui (D-24) |
| `billing-contract.test.ts` | Relatório não traz telefone |
| `billing.test.ts` | **A cobrança não consulta idade (D-27)** |
| `reporting.test.ts` | Todo pagamento cai em exatamente um mês |
| `DueTodayList.test.tsx` | Linha quitada permanece na lista |

**Um teste vermelho aqui não é um bug a consertar. É uma decisão a rediscutir.**

---

## Se algum teste falhar

1. Leia o nome do teste e o comentário acima dele
2. Se ele estiver na tabela acima, **pare** — a mudança pode estar desfazendo uma decisão
3. Caso contrário, corrija o código e rode de novo
4. Nunca ajuste o teste para passar sem entender por que ele quebrou

---

## Fuso horário

`vitest.setup.ts` fixa `TZ=America/Sao_Paulo` (INV-05). Sem isso, uma suíte passaria na máquina
do desenvolvedor e falharia na integração contínua por diferença de ambiente.
