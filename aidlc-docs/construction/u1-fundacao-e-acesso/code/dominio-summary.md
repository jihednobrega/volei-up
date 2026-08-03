# Resumo da Camada de Domínio — U1

**Estágio**: CONSTRUCTION — Code Generation, Steps 3 e 4
**Gerado em**: 2026-07-31T19:04:51Z

---

## Arquivos

| Arquivo | Funções | Responsabilidade |
| ------- | ------: | ---------------- |
| `src/lib/domain/money.ts` | 7 | Valores monetários em centavos inteiros (INV-04) |
| `src/lib/domain/calendar.ts` | 8 | Datas e dia da semana no fuso da escola (INV-05) |
| `src/lib/domain/branch.ts` | 4 | Escopo por filial (INV-08) |
| `src/lib/domain/password.ts` | 3 | Regras de senha e normalização de e-mail |
| `src/lib/domain/throttle.ts` | 3 | Atraso progressivo e limite por origem |
| `src/lib/domain/generators.ts` | 10 | Geradores para testes de propriedade (PBT-07) |

---

## Propriedade verificada

Os cinco módulos são **puros**: sem E/S, sem acesso a banco, sem leitura de relógio.
Toda função que depende do tempo recebe a data de referência como parâmetro (RN-44).

Isso não é preferência de estilo. É o que torna possível:

- testar "quem vence hoje" de forma determinística
- aplicar testes de propriedade, que exigem função pura
- garantir o INV-04 em um único lugar

---

## Ausências deliberadas

| Ausência | Motivo |
| -------- | ------ |
| Conversão de `Cents` para decimal | Quem precisar dela está prestes a violar o INV-04 |
| Leitura de relógio em qualquer função | Tornaria o cálculo temporal impossível de testar |
| Construtor público de `BranchScope` | Uma consulta sem escopo de filial não deve compilar |

---

## Testes

| Módulo | Exemplos | Propriedades |
| ------ | -------: | -----------: |
| money | 8 | 7 |
| calendar | 9 | 7 |
| branch | 8 | 6 |
| password | 9 | 5 |
| throttle | 5 | 6 |
| **Total** | **39** | **31** |

**Meta de cobertura**: 100% em `src/lib/domain/**` (NFR-35), configurada como limite no
`vitest.config.ts` — abaixo disso o build falha.

### Conformidade PBT (modo Parcial)

| Regra | Estado |
| ----- | ------ |
| PBT-02 Round-trip | ✅ `formatBRL` → `parseCents` preserva o valor |
| PBT-03 Invariantes | ✅ 31 propriedades sobre invariantes documentados |
| PBT-07 Qualidade dos geradores | ✅ Geradores de domínio com restrições reais, centralizados |
| PBT-08 Redução e reprodutibilidade | ✅ Semente registrada em falha; redução nunca desabilitada |
| PBT-09 Framework | ✅ fast-check, declarado nas dependências |
| PBT-10 Estratégia complementar | ✅ Exemplos e propriedades coexistem, com propósitos distintos |

---

## Decisões registradas no código

**`parseCents` devolve `null`, nunca zero** (RN-39). Converter entrada inválida silenciosamente
para zero transformaria um erro de digitação num pagamento de R$ 0,00 registrado como válido.

**A ambiguidade do ponto foi resolvida por regra explícita**: exatamente duas casas depois do
ponto significa decimal; qualquer outra quantidade significa separador de milhar. Sem isso,
`1.234` viraria R$ 1,23.

**`resolveDayOfMonth` resolve o dia 31 para o último dia do mês** (RN-45). Sem essa regra, um
aluno com vencimento no dia 31 nunca venceria em fevereiro, abril, junho, setembro e novembro —
cinco meses por ano sem cobrança.

**`resolveActiveBranch` cai na primeira filial permitida quando a escolha é inválida**, em vez
de falhar. O usuário não deve ficar travado porque um identificador antigo ficou guardado na
sessão.

**O atraso progressivo tem teto de 30 segundos** (RN-14). Sem o teto, a regra viraria bloqueio
disfarçado e reintroduziria o vetor de negação de serviço que a decisão Q4=A evitou.
