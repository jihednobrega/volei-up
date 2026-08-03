# Instruções de Teste de Desempenho

**Situação**: ⏳ **Não executados.** Exigem ambiente provisionado.

---

## ⚠️ Antes de tudo: o perfil de carga deste sistema

**Duas pessoas usam este sistema.** O dono e um professor, numa escola com dezenas de alunos.

Teste de carga com centenas de usuários simultâneos aqui não mede nada útil — mediria a Vercel e
o Neon, não a aplicação. O que importa é outra coisa:

> **Quanto tempo a tela leva para responder no 4G da quadra, com o pai do aluno esperando.**

Por isso os requisitos abaixo são de **latência percebida**, não de vazão.

---

## Requisitos

Da NFR Requirements, unidade 1.

| Métrica | Alvo | Por quê |
| ------- | ---- | ------- |
| Lista da aula do dia | < 2s no 4G | O professor abre em pé, antes do treino |
| Lançamento de pagamento | < 2s no 4G | Três toques da US-14 |
| Tela inicial do dono | < 2,5s no 4G | Primeira coisa do dia |
| Relatório do mês | < 3s | Consulta, não tarefa |

---

## Cenários

### D-01 — A consulta central sob volume ⚠️

```sql
EXPLAIN ANALYZE
SELECT s.id, s.name FROM students s
JOIN enrollments e ON e.student_id = s.id
JOIN enrollment_days ed ON ed.enrollment_id = e.id
WHERE e.class_id = $1 AND ed.weekday = 'THURSDAY' AND e.active = true;
```

| Volume | Alvo |
| ------ | ---- |
| 2.000 matrículas | < 50ms no banco |

**Esperado**: uso do índice `(weekday, enrollmentId)`. Varredura sequencial aqui é falha, não
lentidão.

### D-02 — Relatório com faixa alargada

`findPaymentsForReport` busca **24 meses** de pagamentos para atribuir 1 mês. É deliberado (a
atribuição não é expressável em `where`), mas cresce com o histórico.

| Volume | Alvo | Se falhar |
| ------ | ---- | --------- |
| 5.000 pagamentos | < 300ms | Estreitar a faixa para 3 meses, que cobre o caso real |

⚠️ Estreitar a faixa é ajuste de desempenho **com risco de correção**: um pagamento muito
retroativo sairia do relatório. Só fazer com medição, e registrando em `docs/decisoes.md`.

### D-03 — Inadimplência

`delinquencyAction` faz **uma consulta de pagamentos por matrícula** — é o único N+1 conhecido do
projeto.

| Volume | Alvo | Se falhar |
| ------ | ---- | --------- |
| 200 matrículas | < 2s | Agrupar numa consulta só, como `findMonthPaymentsFor` já faz |

**Registrado como dívida potencial**: aceito porque a escola tem dezenas de matrículas, não
milhares. Medir antes de otimizar.

### D-04 — Partida a frio

Ambiente serverless dorme. A primeira requisição do dia paga a inicialização.

| Métrica | Alvo |
| ------- | ---- |
| Partida a frio | < 3s |

Se ultrapassar, a causa provável é o argon2 nativo. Ele é necessário e não deve ser trocado por
alternativa mais fraca por causa de latência de partida.

---

## Como medir

```bash
# Latência de rota, com sessão
curl -w "@curl-format.txt" -o /dev/null -s -b cookies.txt \
  https://homologacao.exemplo/classes/<id>/thursday

# Consulta no banco
psql $DIRECT_URL -c "EXPLAIN ANALYZE <consulta>"
```

Para simular rede de celular, use a limitação do navegador em **Fast 3G** — mais severa que o 4G
real, o que dá margem.

---

## O que **não** medir

| Não medir | Por quê |
| --------- | ------- |
| Usuários simultâneos | São duas pessoas |
| Vazão em requisições por segundo | Idem |
| Teste de estresse até quebrar | Mediria a Vercel, não o sistema |

Medir o que não importa consome tempo e produz número que ninguém vai usar.
