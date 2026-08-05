# Mapa de Histórias × Unidades — Ciclo de UI/UX

**Estágio**: INCEPTION — Units Generation, Parte 2
**Gerado em**: 2026-08-03T22:55:00Z

---

## 1. Histórias por unidade

| Unidade | Histórias | Persona |
| ------- | --------- | ------- |
| **U5** Fundação | US-UI-06, US-UI-08, US-UI-09, US-UI-10, **US-UI-05 (parte)** | P-01, P-04 |
| **U6** Kit | US-UI-11 | P-04 |
| **U7** Telas | US-UI-01, US-UI-02, US-UI-03, US-UI-04, US-UI-07, **US-UI-05 (parte)** | P-01, P-02 |
| **U8** Refinamento | **nenhuma** | — |

## 2. Mapa detalhado

| História | Título | Unidade | Itens | Criticidade |
| -------- | ------ | ------- | ----- | ----------- |
| US-UI-01 | Saber que o pagamento foi registrado | U7 | 3.6 | 🔴 |
| US-UI-02 | Voltar e trocar o aluno sem sair do fluxo | U7 | 3.7 | 🟡 |
| US-UI-03 | Ver mais alunos de uma vez no computador | U7 | 3.3, 3.4 | 🟡 |
| US-UI-04 | Saber que a tela está carregando | U7 | 3.1 | 🔴 |
| US-UI-05 | Enxergar o resultado do mês de relance | **U5 + U7** | 1.8 · 3.5 | 🟡 |
| US-UI-06 | Comparar valores empilhados sem erro de leitura | U5 | 1.8 | 🔴 |
| US-UI-07 | Entender que o registro não existe, em português | U7 | 3.2 | 🟡 |
| US-UI-08 | Enxergar onde estou ao navegar por teclado | U5 | 1.2, 1.4 | 🔴 |
| US-UI-09 | Chegar ao conteúdo sem percorrer a navegação | U5 | 1.4, 1.5 | 🔴 |
| US-UI-10 | Distinguir os campos e ler o que está neles | U5 | 1.1, 1.3 | 🔴 |
| US-UI-11 | Saber qual campo recusou o dado | U6 | 2.2 | 🟡 |

**Cobertura**: as 11 histórias estão alocadas. Nenhuma órfã.

## 3. As duas exceções, declaradas

### US-UI-05 atravessa U5 e U7

Única história em duas unidades. O item **1.8** (componente `Money`, em U5) cria a capacidade de
hierarquia numérica; o item **3.5** (em U7) a aplica às telas financeiras.

Foi declarada como exceção na tabela INVEST de `stories-ui-ux.md` em vez de disfarçada. Poderia
ter sido dividida em duas histórias artificiais, mas "criar um componente" não é história — a
narrativa de usuário só se completa quando o número aparece maior na tela.

**Consequência prática**: a verificação em tela de US-UI-05 acontece ao fim de **U7**, não de U5.
Ao fim de U5 verifica-se apenas que `Money` renderiza sem regressão de formatação.

### U8 não tem história

Corresponde ao escopo excluído, decidido na Questão 6 do planejamento de histórias. Movimento,
ritmo vertical, ícones e alinhamento de login são refinamento de craft sem narrativa de usuário
articulável.

**Como U8 é verificada**: pelos critérios anti-IA AI-09 (ritmo vertical) e AI-10 (centralização),
por RNF-UI-33 (`prefers-reduced-motion`) e pela conferência em tela — não por critério de aceite
de história.

---

## 4. Requisitos por unidade

| Unidade | Requisitos funcionais | Requisitos não-funcionais |
| ------- | --------------------- | ------------------------- |
| **U5** | RF-UI-01 a 09, 17 | RNF-UI-01 a 07, 16, 17 |
| **U6** | RF-UI-10 a 16, 18, 24 | RNF-UI-08, 09, 18 |
| **U7** | RF-UI-19 a 23, 25 a 27 | RNF-UI-23, 24 |
| **U8** | RF-UI-28 a 33 | RNF-UI-33 |
| **Transversais** | — | RNF-UI-10 a 15, 19 a 22 (preservação e verificação, em toda unidade) |

**Cobertura**: 33 RF-UI e 24 RNF-UI alocados. Nenhum órfão.

---

## 5. Critérios anti-IA por unidade

Onde cada um dos 13 critérios é verificado.

| Critério | Verificado em | Estado hoje | Alvo |
| -------- | ------------- | ----------- | ---- |
| AI-01 gradientes | toda unidade (não-regressão) | ✅ | ✅ |
| AI-02 `gray-*`/`slate-*` | U5 (tokens), depois não-regressão | ✅ | ✅ |
| AI-03 `backdrop-blur` | não-regressão | ✅ | ✅ |
| AI-04 `hover:scale`/`transition-all` | U8 (movimento) | ✅ | ✅ |
| AI-05 emoji na UI | U6 (o `×` do Modal vira SVG) | ✅ | ✅ |
| **AI-06 raio e sombra por token** | **U5 + U6** | ❌ 59 ocorrências | ✅ |
| **AI-07 razão h1→h2 ≥ 1,5** | **U5** | ❌ 1,11 | ✅ |
| **AI-08 mais de um breakpoint** | **U7** | ❌ 0 | ✅ |
| **AI-09 ritmo vertical único** | **U8** | ❌ 4 ritmos | ✅ |
| **AI-10 sem centralização por falta de recurso** | **U8** | ❌ 2 telas | ✅ |
| AI-11 copy de domínio | toda unidade (preservação) | ✅ | ✅ |
| AI-12 ícone nunca decorativo | U8 | ✅ n/a | ✅ |
| AI-13 grid simétrico de features | não-regressão | ✅ | ✅ |

Os **5 critérios que hoje falham** distribuem-se: 2 em U5, 1 compartilhado U5+U6, 1 em U7, 2 em U8.
Nenhuma unidade fecha todos sozinha — o filtro anti-IA só está satisfeito ao fim de U8.

---

## 6. Personas por unidade

| Unidade | P-01 Dono | P-02 Professor | P-03 Responsável | P-04 Teclado/contraste |
| ------- | --------- | -------------- | ---------------- | ---------------------- |
| U5 | ✅ US-UI-06 | — | — | ✅ US-UI-08, 09, 10 |
| U6 | — | — | — | ✅ US-UI-11 |
| U7 | ✅ US-UI-01 a 05 | ✅ US-UI-04, 07 | indireto | — |
| U8 | — | — | — | — |

**P-04 é servida por U5 e U6** — as duas primeiras unidades. As falhas WCAG de nível A ficam
corrigidas já em U5, antes de qualquer trabalho estético.

**P-03 (Responsável)** não tem história direta, como no ciclo original: não é usuária do sistema.
É afetada indiretamente por US-UI-01, já que a confirmação protege o registro que sustenta a
cobrança que ela recebe.

---

## 7. Validação final

| Verificação | Resultado |
| ----------- | --------- |
| Toda história do escopo aprovado está em ao menos uma unidade | ✅ 11 de 11 |
| Todo item do plano está em exatamente uma unidade | ✅ 28 de 28, sem duplicata nem órfão |
| Ordem das unidades respeita o grafo de dependências | ✅ matriz triangular inferior |
| Nenhuma unidade termina em estado visualmente incoerente | ✅ ver nota abaixo |
| Todo RF-UI e RNF-UI está alocado | ✅ 33 + 24 |
| Nenhuma unidade depende de `lib/domain`, `lib/actions`, `lib/db` ou `prisma/` | ✅ |

**Nota sobre coerência visual ao fim de cada unidade**:

- **U5** termina com tokens novos aplicados na fundação, mas com as telas ainda usando classes
  antigas. **Isso é coerente**: os tokens acrescentam, não substituem, e nada quebra visualmente
- **U6** termina com os primitivos criados e substituídos — estado coerente e verificável
- **U7** mantém 3.3 e 3.4 juntos e por último exatamente para não terminar incoerente
- **U8** é refinamento; qualquer subconjunto seu é coerente
