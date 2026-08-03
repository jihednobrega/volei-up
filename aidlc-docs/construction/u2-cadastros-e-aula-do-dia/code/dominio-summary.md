# Resumo da Camada de Domínio — U2

**Estágio**: CONSTRUCTION — Code Generation, Steps 2 e 3
**Gerado em**: 2026-07-31T19:04:51Z

---

## Arquivos

| Arquivo | Funções | Responsabilidade |
| ------- | ------: | ---------------- |
| `src/lib/domain/cpf.ts` | 4 | Validação, normalização, formatação e máscara |
| `src/lib/domain/student.ts` | 6 | Idade, menoridade, exigência de responsável |
| `src/lib/domain/class.ts` | 6 | Dias, tabela de preços, visibilidade |
| `src/lib/domain/enrollment.ts` | 12 | **Os três invariantes centrais** |

Todos puros: sem E/S, sem leitura de relógio. A data de referência é sempre parâmetro.

---

## Testes

| Módulo | Exemplos | Propriedades |
| ------ | -------: | -----------: |
| cpf | 8 | 6 |
| student | 11 | 6 |
| class | 12 | 5 |
| enrollment | 17 | 7 |
| **Total** | **48** | **24** |

---

## Os geradores são o que dá valor a esses testes (PBT-07)

**`validCpf` calcula os dígitos verificadores.** Gerar 11 dígitos aleatórios produziria CPF
válido em cerca de 1% dos casos — o caminho de sucesso nunca seria exercitado.

**`eighteenthBirthdayBoundary` constrói a referência a partir da data de nascimento**,
deslocada em −1, 0 e +1 dia. Datas aleatórias quase nunca cairiam no aniversário exato — que é
o único ponto onde a regra de menoridade pode quebrar.

**`amountStateWithReference` gera datas antes, em cima e depois da vigência.** O ponto exato é
onde `amountInForce` quebraria se a comparação fosse estrita em vez de inclusiva.

---

## Decisões registradas no código

**`priceFor` devolve `null`, nunca zero** (RN-71). Devolver zero faria uma matrícula sem preço
definido virar silenciosamente uma isenção.

**`isValidCpf` recusa sequências repetidas.** `11111111111` passa na aritmética dos dígitos
verificadores; sem a checagem específica, `00000000000` seria aceito.

**`ageOn` desconta o aniversário ainda não ocorrido no ano.** Sem isso, quem faz 18 em dezembro
seria tratado como adulto em janeiro, e o sistema deixaria de exigir responsável de um menor.

**`checkGuardian` devolve quais campos faltam**, não um booleano — a mensagem precisa dizer o
que preencher.

**`amountInForce` é derivação, não promoção.** Não há rotina de virada de mês. Uma tarefa
agendada poderia falhar, atrasar ou executar duas vezes, e o valor cobrado passaria a depender
de infraestrutura em vez de regra.

**`findScheduleConflicts` devolve conflitos para avisar, não bloqueia.** O dono sabe coisas que
o sistema não sabe: treino extra, reposição, quadra diferente.

**`daysBelongToClass` carrega o aviso mais importante da unidade**: sem ela, um aluno
matriculado num dia em que a turma não funciona nunca apareceria em lista alguma.

---

## Um teste que protege a política de preços

`priceFor(TABLE, 2) < priceFor(TABLE, 1) * 2` afirma que dois dias custa **menos** que o dobro.

Se alguém "otimizar" a tabela para um valor por dia multiplicado, esse teste falha — e a
política de preços que a escola de fato pratica fica preservada.

---

## O cenário do Joãozinho, transcrito

```typescript
trainsOnDay(joaozinho, 'TUESDAY')  // true
trainsOnDay(joaozinho, 'THURSDAY') // false
trainsOnDay(maria, 'THURSDAY')     // true
```

É o critério de aceite da US-13 como teste. Se a modelagem mudar e Joãozinho passar a aparecer
na quinta, quebra aqui.
