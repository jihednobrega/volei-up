# Componentes Lógicos de Infraestrutura

**Estágio**: CONSTRUCTION — NFR Design
**Gerado em**: 2026-07-31T19:04:51Z

> Componentes que existem para atender requisitos **não funcionais**. Distintos dos componentes
> de domínio C-01 a C-13, definidos no Application Design.

---

## LC-01 — Limitador de requisições

**Módulo**: `lib/infra/rate-limit.ts` · **Atende**: PS-03, SECURITY-11

| Aspecto | Definição |
| ------- | --------- |
| Armazenamento | Tabela `TentativaAcesso`, acrescida do endereço de origem |
| Dimensão 1 | Por e-mail — atraso progressivo (RN-12) |
| Dimensão 2 | Por origem — limite de requisições em janela deslizante |
| Aplicação | Somente no endpoint de autenticação, o único público |
| Resposta ao exceder | Genérica, idêntica à de credencial inválida |
| Limpeza | Registros anteriores à janela são descartáveis |

**Sem serviço externo.** Um armazenamento em memória dedicado acrescentaria custo mensal e um
ponto de falha para proteger um endpoint acessado por vinte pessoas.

---

## LC-02 — Cliente de banco de dados

**Módulo**: `lib/db/client.ts` · **Atende**: PE-01, PE-02

| Aspecto | Definição |
| ------- | --------- |
| Instanciação | Uma única vez por processo, reaproveitada entre invocações |
| Conexão | Endpoint com pool do provedor |
| Limite no cliente | Conservador, compatível com execução serverless |
| Vida das conexões | Curta |
| Fronteira | **Único módulo que importa o cliente do ORM** |

A última linha é regra estrutural do Application Design, reforçada aqui: nenhum componente de
domínio, action ou tela acessa o banco diretamente.

---

## LC-03 — Tratador global de erro

**Módulo**: `app/error.tsx`, `app/global-error.tsx`, `lib/infra/erro.ts` · **Atende**: PR-03, PR-04, NFR-26

| Responsabilidade | Comportamento |
| ---------------- | ------------- |
| Capturar exceção não tratada | Impede que detalhe interno chegue ao usuário |
| Registrar | Com identificador de correlação e pilha, apenas internamente |
| Responder | Mensagem genérica e acionável |
| Falhar fechado | Nenhum caminho de erro concede acesso |

**Distinção deliberada**: erro de validação **não** passa por aqui — é valor de retorno da
action, com mensagem específica. Este componente trata apenas o inesperado.

---

## LC-04 — Registrador estruturado

**Módulo**: `lib/infra/log.ts` · **Atende**: PO-01, PO-02, PO-03, SECURITY-03

| Aspecto | Definição |
| ------- | --------- |
| Formato | Estruturado, legível por máquina |
| Campos obrigatórios | Data e hora, correlação, nível, mensagem |
| Campos condicionais | Usuário e unidade, quando houver sessão |
| Filtro de sensíveis | **Lista de permissão** — campo novo nasce fora do registro |
| Categorias | Erro de aplicação · Evento de segurança |

**Proibição implementada, não apenas documentada**: o filtro por lista de permissão garante que
senha, hash, CPF, telefone e segredo de MFA não atravessem o registrador, mesmo que alguém
passe o objeto inteiro por engano.

---

## LC-05 — Gestão de cache

**Módulo**: convenções sobre o cache do framework · **Atende**: PD-01

| Etiqueta | Conteúdo | Revalidação |
| -------- | -------- | ----------- |
| `turmas` | Lista e detalhe de turmas | Ao criar, editar ou inativar turma |
| `unidades` | Lista de unidades | Ao criar, editar ou inativar unidade |

**Explicitamente sem cache**: alunos, matrículas, pagamentos, despesas, relatórios, vencimentos.

> Dado financeiro servido de cache reproduz exatamente a sensação da planilha não confiável —
> o problema que o sistema existe para resolver. A regra não é técnica, é de produto.

---

## LC-06 — Executor de repetição

**Módulo**: `lib/infra/retry.ts` · **Atende**: PR-01

| Aspecto | Definição |
| ------- | --------- |
| Escopo | **Somente leituras** |
| Tentativas | Até 2 repetições |
| Espera | Crescente entre tentativas |
| Condição | Apenas falhas transitórias de rede ou conexão |
| Escritas | **Nunca envolvidas por este componente** |

O componente é intencionalmente incapaz de envolver uma escrita. Torná-lo genérico convidaria a
aplicá-lo, um dia, a um lançamento de pagamento — produzindo duplicidade financeira.

---

## LC-07 — Propagação de correlação

**Módulo**: `lib/infra/correlacao.ts` · **Atende**: PO-01

Gera um identificador por requisição e o disponibiliza a todos os registros gerados por ela,
sem exigir que cada chamada o repasse manualmente.

---

## 8. O que **não** será construído

Registro deliberado, para que ausências sejam entendidas como decisão e não como esquecimento.

| Componente | Por que não |
| ---------- | ----------- |
| Fila de mensagens | Nenhuma operação é assíncrona. O envio de cobrança é manual, por link |
| Disjuntor (circuit breaker) | Há uma única dependência externa — o banco. Sem ele, a aplicação não funciona; interromper chamadas não melhora nada |
| Cache distribuído em memória | O cache do framework atende. Um serviço externo seria custo mensal e ponto de falha |
| Monitoramento de desempenho por transação | Vinte usuários geram mais dado do que capacidade de análise |
| Balanceador e configuração de rede | Gerenciados pela plataforma. Fora do controle do projeto |
| Réplica de leitura | Desnecessária na escala-alvo |
| Serviço externo de rate limiting | Um endpoint público não justifica |

> Cada linha desta tabela é um componente que **não** precisará ser mantido, documentado,
> pago nem explicado a um sucessor. A ausência é o benefício.

---

## 9. Integração entre os componentes

```text
REQUISICAO
    |
    +-- LC-07 Correlacao      gera identificador
    |
    +-- Middleware de rota     autenticacao
    |
    +-- [se autenticacao]  LC-01 Limitador     por origem e por conta
    |
    +-- Server Action / Server Component
    |     |
    |     +-- Guarda de papel   produz EscopoUnidade
    |     +-- Validacao Zod
    |     +-- Dominio           funcoes puras
    |     +-- LC-06 Repeticao   [somente leituras]
    |     +-- LC-02 Cliente     unica fronteira com o banco
    |     +-- LC-05 Cache       revalidacao em alteracao
    |
    +-- [em falha] LC-03 Tratador global
    |
    +-- LC-04 Registrador       com correlacao, sem dado sensivel
```

---

## 10. Verificação

| Item | Estado |
| ---- | ------ |
| SECURITY-11 atendido por componente concreto | ✅ LC-01 |
| Requisitos de desempenho NFR-06 a NFR-11 cobertos | ✅ LC-05, PD-02, PD-03, PD-04 |
| Nenhum componente sem requisito que o justifique | ✅ Todos mapeados |
| Ausências registradas com justificativa | ✅ Seção 8 |
| Pendências remanescentes | SECURITY-14 — alertas e retenção, no Infrastructure Design |
