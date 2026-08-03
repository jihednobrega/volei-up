# Design de Infraestrutura

**Estágio**: CONSTRUCTION — Infrastructure Design
**Gerado em**: 2026-07-31T19:04:51Z

> **Escopo de sistema.** Definido uma vez, na U1. Vale para as quatro unidades.

**Decisões**: Q1=B (três ambientes) · Q2=A (Brasil, mesma região) · Q3=A (segurança no banco,
erros na plataforma) · Q4=A (rotina agendada de alertas) · Q5=A (domínio da escola) · Q6=A
(segredos no painel, provisionamento manual documentado)

---

## 1. Mapa componente lógico → infraestrutura

| Componente lógico | Infraestrutura | Observação |
| ----------------- | -------------- | ---------- |
| LC-01 Limitador de requisições | Tabela `TentativaAcesso` no Postgres | Sem serviço externo |
| LC-02 Cliente de banco | Endpoint com pool do Neon | Instância única por processo |
| LC-03 Tratador global de erro | Runtime da aplicação | Sem recurso dedicado |
| LC-04 Registrador estruturado | Saída padrão → registros da plataforma | Eventos de segurança vão ao banco |
| LC-05 Gestão de cache | Cache do framework, na plataforma | Sem cache distribuído |
| LC-06 Executor de repetição | Código da aplicação | Sem recurso dedicado |
| LC-07 Correlação | Código da aplicação | Sem recurso dedicado |
| C-04 Auditoria | Tabela `RegistroAuditoria` no Postgres | **Retenção permanente** |
| Rotina de alertas | Agendamento da plataforma | Novo — atende SECURITY-14 |

**Observação de proporção**: cinco dos sete componentes lógicos não exigem recurso de
infraestrutura algum. São código. Isso é consequência direta das decisões de não construir fila,
disjuntor, cache distribuído nem monitoramento por transação.

---

## 2. Computação

| Item | Definição |
| ---- | --------- |
| Serviço | Vercel, plano **Pro** |
| Motivo do plano | O plano gratuito **veda uso comercial**; este é sistema de cliente |
| Região de execução | **São Paulo**, ou a região brasileira disponível no plano |
| Modelo | Serverless, escala automática |
| Agendamento | Recurso de rotinas agendadas do plano Pro, para os alertas |

> ⚠️ **Verificar antes de contratar**: disponibilidade da região brasileira para funções no
> plano Pro. Caso indisponível, aplicação e banco migram **juntos** para a mesma região
> alternativa — nunca separados.

---

## 3. Banco de dados

| Item | Definição |
| ---- | --------- |
| Serviço | Neon (PostgreSQL gerenciado), plano **pago** |
| Motivo do plano | O gratuito não oferece backup com retenção; o sistema guarda o financeiro da escola |
| Versão | PostgreSQL 16+ |
| Região | **A mesma da computação** — requisito, não preferência |
| Conexão | Endpoint com pool, TLS obrigatório |
| Criptografia | Em repouso pelo provedor; em trânsito por TLS (SECURITY-01) |
| Backup | Automático, diário |
| Retenção de backup | Mínimo de 7 dias |
| RPO | 24 horas *(risco aceito — decisão Q4 do NFR Requirements)* |
| RTO | 4 horas |

### Bancos por ambiente

| Ambiente | Banco | Dados |
| -------- | ----- | ----- |
| Desenvolvimento | Local ou ramo do Neon | Massa sintética |
| Homologação | Banco próprio | Massa sintética; **o cliente pode lançar pagamentos de teste** |
| Produção | Banco próprio | Dados reais |

> A separação do banco de homologação é o que permite ao dono da escola experimentar sem
> contaminar o financeiro real. Sem ela, a homologação a cada unidade — decidida no Units
> Generation — não seria segura a partir da U3.

---

## 4. Observabilidade *(SECURITY-14 — resolvido)*

### Destino dos registros

| Tipo | Destino | Retenção | Imutável pela aplicação |
| ---- | ------- | -------- | :---------------------: |
| **Eventos de segurança** | Tabela `RegistroAuditoria` | **Permanente** | ✅ Sem operação de exclusão |
| Erros de aplicação | Registros da plataforma | Conforme o plano | ✅ |
| Requisições | Registros da plataforma | Conforme o plano | ✅ |

**Como o SECURITY-14 é atendido**: a regra exige retenção mínima de 90 dias para registros
relevantes à segurança e que a aplicação não possa apagar os próprios registros. Os eventos de
segurança estão em tabela do banco, sem nenhuma operação de exclusão exposta — retenção
permanente, portanto acima dos 90 dias, e imutável por construção.

Erro de aplicação tem outra finalidade: diagnosticar um problema relatado, geralmente em horas
ou dias. A retenção da plataforma atende, e evitar um serviço externo poupa custo mensal
recorrente do cliente.

### Alertas

| Item | Definição |
| ---- | --------- |
| Mecanismo | Rotina agendada consultando `RegistroAuditoria` |
| Frequência | A cada hora |
| Destinatário | **O desenvolvedor**, por e-mail — não o cliente |

**Condições que disparam alerta**

| Condição | Limiar |
| -------- | ------ |
| Falhas de autenticação para o mesmo e-mail | Acima do esperado numa janela de 1 hora |
| Falhas de autenticação da mesma origem | Acima do esperado numa janela de 1 hora |
| Acessos negados por papel | Qualquer ocorrência repetida |
| Tentativa de acesso a unidade não vinculada | Qualquer ocorrência |

> **Por que o destinatário é o desenvolvedor**: o dono da escola não sabe o que fazer com "12
> falhas de autenticação na última hora". Alerta que o destinatário não entende é ruído, e
> ruído treina as pessoas a ignorarem alertas — inclusive os que importam.

---

## 5. Rede e domínio

| Item | Definição |
| ---- | --------- |
| Domínio | Próprio da escola, **registrado em nome dela** |
| TLS | Certificado gerenciado pela plataforma, renovação automática |
| Cabeçalhos de segurança | CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` |
| Balanceamento e roteamento | Geridos pela plataforma |

**Sobre a titularidade do domínio**: registrado em nome da escola desde o início. Um domínio no
nome do desenvolvedor significaria que, no dia em que a relação terminar, o sistema do cliente
depende de alguém renovar um registro.

---

## 6. Segredos

| Item | Definição |
| ---- | --------- |
| Armazenamento | Variáveis de ambiente no painel da plataforma, por ambiente |
| No repositório | **Nenhum segredo.** `.env.local` no `.gitignore` |
| Rotação | Manual, documentada no procedimento operacional |

**Segredos necessários**

| Segredo | Uso |
| ------- | --- |
| Cadeia de conexão do banco | Acesso ao Postgres |
| Chave de sessão | Assinatura de sessão do Auth.js |
| Credenciais de envio de e-mail | Rotina de alertas |

---

## 7. Provisionamento

Criação manual, com passo a passo documentado (Q6=A).

**Justificativa**: a infraestrutura são três recursos — projeto na plataforma, banco e domínio.
Descrevê-los como código custaria mais tempo do que criá-los. O que o NFR-42 exige é que um
sucessor saiba **como recriar**, e isso um procedimento escrito entrega.

O passo a passo será produzido na etapa de Build and Test, junto às instruções de implantação.

---

## 8. Custos recorrentes

| Item | Valor aproximado | Responsável |
| ---- | ---------------- | ----------- |
| Vercel Pro | US$ 20/mês | **Cliente** |
| Neon, plano pago | US$ 25/mês | **Cliente** |
| Domínio | ~R$ 50/ano | **Cliente** |
| Envio de e-mail para alertas | Faixa gratuita atende | **Cliente** |
| Serviço externo de registros | — | **Não contratado** |
| Serviço de rate limiting | — | **Não contratado** |
| Monitoramento por transação | — | **Não contratado** |

**Total: cerca de US$ 45/mês**, contratado em nome da escola.

As três últimas linhas são deliberadas. Cada serviço não contratado é um custo mensal que o
cliente não paga e uma dependência que o sucessor não precisa entender.

---

## 9. Conformidade final de segurança

| Regra | Estado | Onde |
| ----- | ------ | ---- |
| SECURITY-01 Criptografia | ✅ Conforme | Seção 3 — em repouso e em trânsito |
| SECURITY-02 Log de intermediários | ⚪ N/A | Plataforma gerenciada |
| SECURITY-03 Log de aplicação | ✅ Conforme | LC-04, sem dado sensível |
| SECURITY-04 Cabeçalhos HTTP | ✅ Conforme | Seção 5 |
| SECURITY-05 Validação | ✅ Conforme | Zod no servidor |
| SECURITY-06 Menor privilégio | ⚪ N/A | Sem IAM próprio |
| SECURITY-07 Rede restritiva | ⚪ N/A | Sem VPC sob gestão do projeto |
| SECURITY-08 Controle de acesso | ✅ Conforme | Guardas, allow list, escopo de unidade |
| SECURITY-09 Hardening | ✅ Conforme | Erros genéricos, sem credencial padrão |
| SECURITY-10 Cadeia de suprimentos | ✅ Conforme | NFR Requirements, seção 6 |
| SECURITY-11 Design seguro | ✅ Conforme | NFR Design, PS-03 |
| SECURITY-12 Autenticação | ✅ Conforme | Functional Design, RN-01 a RN-16 |
| SECURITY-13 Integridade | ✅ Conforme | Auditoria com autor, data e antes/depois |
| **SECURITY-14 Alertas e retenção** | ✅ **Conforme** *(resolvido aqui)* | Seção 4 |
| SECURITY-15 Exceções | ✅ Conforme | NFR Design, PR-01 a PR-04 |

### 🎯 Nenhuma pendência de segurança em aberto

**12 regras conformes · 3 marcadas N/A com justificativa · 0 em aberto.**

Todas as quatro pendências abertas na Requirements Analysis foram fechadas nos estágios em que
haviam sido atribuídas: SECURITY-10 e SECURITY-12 em NFR Requirements e Functional Design,
SECURITY-11 em NFR Design, SECURITY-14 aqui.
