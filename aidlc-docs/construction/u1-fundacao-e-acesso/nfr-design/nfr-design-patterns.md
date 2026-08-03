# Padrões de Design Não Funcional

**Estágio**: CONSTRUCTION — NFR Design
**Gerado em**: 2026-07-31T19:04:51Z

> **Escopo de sistema.** Definido uma vez, na U1. Aplica-se às quatro unidades.

**Decisões**: Q1=B (rate limiting por origem) · Q2=C (pool duplo) · Q3=B (cache seletivo) ·
Q4=B (repetir leitura, nunca escrita) · Q5=C (índices verificados com massa) · Q6=B
(observabilidade com correlação)

---

## 1. Padrões de segurança

### PS-01 — Defesa em profundidade no acesso

Três camadas independentes, nenhuma delas sendo a única linha de defesa (SECURITY-11):

```text
1. MIDDLEWARE DE ROTA      bloqueia navegacao nao autenticada
2. GUARDA NA OPERACAO      verifica papel dentro de cada action e consulta
3. PROJECAO NA CONSULTA    o dado proibido nunca sai do banco
```

**Atende**: SECURITY-08, INV-06, NFR-17

### PS-02 — Impossibilitar em vez de proibir

Padrão estrutural aplicado em dois pontos, com a mesma técnica:

| Aplicação | Mecanismo |
| --------- | --------- |
| Allow list do professor (INV-06) | Conjunto fechado de consultas em `lib/db/professor/`, com projeção fixa |
| Escopo de unidade (INV-08) | Tipo `EscopoUnidade` sem construtor público, produzido apenas pelas guardas |

Em ambos, o erro não é proibido por convenção — é **inexpressável**. Uma consulta sem escopo de
unidade não compila; uma consulta do professor não tem como carregar campo proibido.

**Atende**: INV-06, INV-08, NFR-17, NFR-18, SECURITY-08

### PS-03 — Rate limiting em duas dimensões *(SECURITY-11 — resolvido)*

O sistema tem **um único endpoint público**: a autenticação. Ele recebe dois controles
complementares:

| Dimensão | Mecanismo | Protege contra |
| -------- | --------- | -------------- |
| **Por conta** | Atraso progressivo por e-mail (RN-12), até 30s | Ataque de senha contra uma conta conhecida |
| **Por origem** | Limite de requisições por endereço, em janela deslizante | Varredura de muitos e-mails, uma tentativa cada |

**Por que as duas**: o atraso por conta protege *a conta*, não *o serviço*. Um atacante que
tente mil e-mails diferentes uma vez cada nunca dispara o atraso, porque a contagem é por
e-mail. O limite por origem fecha exatamente essa lacuna.

**Armazenamento**: a mesma tabela `TentativaAcesso`, acrescida do endereço de origem. Não há
serviço externo — seria custo e ponto de falha para um sistema com um endpoint público.

**Comportamento ao exceder**: resposta genérica, idêntica à de credencial inválida. Informar
"limite excedido" revelaria ao atacante que o mecanismo existe e onde está o teto.

**Atende**: SECURITY-11, SECURITY-12

### PS-04 — Cabeçalhos e validação

| Padrão | Aplicação |
| ------ | --------- |
| Cabeçalhos de segurança | CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` em toda resposta HTML |
| Validação de esquema | Zod no servidor, em 100% das entradas. A validação no cliente é apenas experiência |
| Consulta parametrizada | Via ORM. Sem concatenação de entrada em SQL |

**Atende**: SECURITY-04, SECURITY-05

---

## 2. Padrões de desempenho

### PD-01 — Cache seletivo por natureza do dado

| Natureza | Política | Justificativa |
| -------- | -------- | ------------- |
| **Turmas e unidades** | Cache com revalidação por evento de alteração | Mudam raras vezes por mês, são lidas em quase toda tela |
| **Alunos e matrículas** | Sem cache | Mudam com frequência; lista desatualizada gera erro operacional |
| **Financeiro** | **Nunca em cache** | Ver saldo desatualizado reproduz a sensação da planilha não confiável — o problema que o sistema veio resolver |

**Regra de invalidação**: toda ação que altera turma ou unidade revalida a etiqueta de cache
correspondente, na mesma operação.

**Atende**: NFR-06 a NFR-10

### PD-02 — Renderização no servidor por padrão

Componentes de servidor como padrão; interatividade no cliente apenas onde há formulário,
modal ou ação. Reduz o JavaScript entregue — o que importa quando o usuário está na quadra com
rede móvel.

**Atende**: NFR-06, NFR-07, NFR-46

### PD-03 — Índices verificados sob volume real

Índices definidos junto ao esquema **e verificados com massa no alvo de escala** (1.500
alunos), não com banco vazio.

Consultas críticas a verificar:

| Consulta | Índice esperado |
| -------- | --------------- |
| Alunos da turma no dia | Composto sobre matrícula, turma e dia |
| Vencimentos do dia | Sobre dia de vencimento e situação ativa |
| Pagamentos do período | Sobre data e unidade |
| Unidades do usuário | Sobre usuário |
| Busca de aluno por nome | Textual |

**Por que sob volume**: qualquer consulta é rápida sobre dez registros. Verificar índice com
banco vazio não prova nada, e o NFR-07 exige menos de um segundo na lista da aula.

**Atende**: NFR-07, NFR-08, NFR-09

### PD-04 — Ausência de N+1

Consultas que retornam listas com dados relacionados carregam o relacionado na mesma consulta.
A lista da aula do dia é o caso crítico: um acesso ao banco por aluno transformaria uma
consulta em dezenas.

**Atende**: NFR-07

---

## 3. Padrões de resiliência

### PR-01 — Repetir leitura, nunca escrita

| Operação | Política |
| -------- | -------- |
| **Leitura** | Até 2 repetições, com espera crescente, em falha transitória |
| **Escrita** | **Nunca repetida automaticamente** |

**Por quê**: um lançamento de pagamento repetido automaticamente produz **duplicidade
financeira**. É precisamente a classe de erro que destrói a confiança no controle financeiro —
e a confiança no controle financeiro é o produto sendo entregue.

Em falha de escrita, o erro sobe para o tratador global e o usuário é orientado a tentar
novamente, decidindo conscientemente.

**Atende**: NFR-22, NFR-23, SECURITY-15

### PR-02 — Transação em operação composta

Operações que gravam mais de uma tabela relacionada ocorrem em transação única.

| Operação | Tabelas |
| -------- | ------- |
| Matricular aluno | Matrícula e seus dias |
| Criar usuário | Usuário e seus vínculos de unidade |
| Lançar pagamento | Pagamento e registro de auditoria |

**Caso crítico**: matrícula sem dias violaria o INV-01 e produziria aluno invisível em toda
lista de chamada.

**Atende**: NFR-25, INV-01

### PR-03 — Falha fecha o acesso

Nenhum caminho de erro concede permissão, contorna validação ou expõe detalhe interno. Falha
ao gravar auditoria aborta a operação inteira (RN-36).

**Atende**: NFR-23, NFR-24, SECURITY-15

### PR-04 — Erro esperado como valor, falha inesperada como exceção

| Tipo | Tratamento | Ao usuário |
| ---- | ---------- | ---------- |
| Validação e regra de negócio | Retorno `{ ok: false, erro }` | Mensagem específica e acionável |
| Autorização negada | Interrupção pela guarda | Negação |
| Falha inesperada | Exceção capturada pelo tratador global | Mensagem genérica; detalhe apenas no registro interno |

**Atende**: NFR-26, RNF-17, SECURITY-15

---

## 4. Padrões de escala

### PE-01 — Pool de conexões em duas camadas

| Camada | Mecanismo | Evita |
| ------ | --------- | ----- |
| **Provedor** | Endpoint com pool do Neon | Esgotamento do limite de conexões do servidor |
| **Cliente** | Limite conservador no cliente do ORM, conexões de vida curta | Uma única instância abrir conexões em excesso |

**Por que as duas**: resolvem metades diferentes do problema. É o erro mais comum de aplicações
Next com Postgres em produção, e a falha correspondente — intermitente, sob carga, sem
reprodução em desenvolvimento — é das mais difíceis de diagnosticar.

**Atende**: NFR-01 a NFR-04

### PE-02 — Instância única do cliente de banco

O cliente do ORM é instanciado uma única vez por processo e reaproveitado entre invocações, em
vez de criado por requisição.

**Atende**: NFR-04, PE-01

---

## 5. Padrões de observabilidade

### PO-01 — Identificador de correlação

Toda requisição recebe um identificador propagado por todos os registros que ela gerar.

**Por quê**: é o que transforma "o sistema deu erro ontem" em diagnóstico possível. Sem ele, o
relato do cliente não se conecta a nenhum registro.

### PO-02 — Registro estruturado

| Campo | Sempre presente |
| ----- | --------------- |
| Data e hora | ✅ |
| Identificador de correlação | ✅ |
| Nível | ✅ |
| Mensagem | ✅ |
| Usuário e unidade | Quando houver sessão |

**Proibição absoluta**: senha, hash, CPF, telefone e segredo de MFA nunca aparecem em registro
(RN-34, SECURITY-03).

### PO-03 — Eventos de segurança

Entrada, falha de entrada, acesso negado e excedente de limite são registrados como eventos de
segurança, distintos de erro de aplicação.

**Atende**: SECURITY-03, SECURITY-14 *(parcialmente — alertas e retenção pertencem ao
Infrastructure Design)*

---

## 6. Mapa padrão × requisito

| Padrão | Requisitos atendidos |
| ------ | -------------------- |
| PS-01 Defesa em profundidade | SECURITY-08, NFR-17 |
| PS-02 Impossibilitar em vez de proibir | INV-06, INV-08, NFR-17, NFR-18 |
| PS-03 Rate limiting | **SECURITY-11**, SECURITY-12 |
| PS-04 Cabeçalhos e validação | SECURITY-04, SECURITY-05 |
| PD-01 Cache seletivo | NFR-06 a NFR-10 |
| PD-02 Servidor por padrão | NFR-06, NFR-07, NFR-46 |
| PD-03 Índices sob volume | NFR-07 a NFR-09 |
| PD-04 Ausência de N+1 | NFR-07 |
| PR-01 Repetir leitura | NFR-22, NFR-23 |
| PR-02 Transação | NFR-25, INV-01 |
| PR-03 Falha fecha | NFR-23, NFR-24 |
| PR-04 Erro como valor | NFR-26 |
| PE-01 Pool duplo | NFR-01 a NFR-04 |
| PE-02 Instância única | NFR-04 |
| PO-01 a PO-03 Observabilidade | SECURITY-03, SECURITY-14 (parcial) |

---

## 7. Conformidade

| Regra | Estado |
| ----- | ------ |
| **SECURITY-11** | ✅ **Conforme** — rate limiting em duas dimensões (PS-03); lógica de segurança isolada (PS-01, PS-02); cenário de abuso endereçado |
| SECURITY-15 | ✅ Conforme — PR-01, PR-03, PR-04 |
| SECURITY-05 | ✅ Conforme — PS-04 |
| SECURITY-14 | ⚠️ **Pendente** — registro definido (PO-01 a PO-03); **alertas e retenção de 90 dias** devidos no Infrastructure Design |

**Pendência remanescente do projeto**: apenas SECURITY-14. Todas as demais regras de segurança
aplicáveis estão conformes ou marcadas como N/A com justificativa.
