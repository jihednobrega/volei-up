# Pergunta de Esclarecimento — NFR Design (U1)

**Estágio**: CONSTRUCTION — NFR Design (esclarecimento)
**Criado em**: 2026-07-31T19:04:51Z

---

## Resposta incompleta — Question 2 (conexões com o banco)

Você marcou **`X) Outro`**, mas a descrição após a tag ficou em branco. A opção X só é
interpretável acompanhada da descrição — sem ela, eu teria que adivinhar, e essa decisão afeta
o comportamento do sistema sob carga em produção.

**Contexto, para facilitar**: funções serverless escalam horizontalmente e cada instância abre
suas próprias conexões, contra um limite fixo do Postgres. As opções originais eram: **A** pool
do provedor, **B** limites no cliente do ORM, **C** os dois.

### Clarification Question 1

O que você quis indicar na Question 2?

A) **Era para ser C** — pool do provedor mais limites no cliente, conforme a recomendação

B) **Nenhuma tratativa por ora** — deixar como está e resolver se o problema aparecer em produção

C) **Outra abordagem** — descreva qual após a tag

X) **Decida você** — aplico a recomendação técnica e registro a decisão como minha

[Answer]: 

> **Recomendação: A.** É a opção C original. As duas camadas resolvem metades diferentes do
> problema, o custo é de configuração e não de desenvolvimento, e é o erro mais comum de
> aplicações Next com Postgres em produção.
>
> A opção B tem um risco específico: esgotamento de conexão não aparece em desenvolvimento nem
> em homologação com dois usuários. Aparece em produção, sob uso real, como erro intermitente —
> e o cliente vive isso como "o sistema falha às vezes", que é o pior tipo de falha para a
> confiança de um usuário com pouca familiaridade técnica.

---

## As demais respostas estão registradas e sem ambiguidade

| Questão | Resposta | Efeito |
| ------- | -------- | ------ |
| 1 — Rate limiting | **B** | Limite por origem além do atraso por conta. **Resolve SECURITY-11** |
| 3 — Cache | **B** | Cache em turmas e unidades; nunca em dado financeiro ou de matrícula |
| 4 — Resiliência | **B** | Repetição em leituras; nunca em escritas |
| 5 — Índices | **C** | Verificados com massa no alvo de escala |
| 6 — Observabilidade | **B** | Eventos de segurança e erros, com identificador de correlação |

---
