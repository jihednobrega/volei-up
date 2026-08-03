# Requisitos Não Funcionais — Sistema de Gestão da Escola de Vôlei UP

**Estágio**: CONSTRUCTION — NFR Requirements
**Gerado em**: 2026-07-31T19:04:51Z

> **Escopo de sistema.** Este estágio roda uma única vez, na U1. Os requisitos aqui valem para
> as quatro unidades, não apenas para a fundação.

**Decisões**: Q1=C (multi-unidade) · Q2=B (desempenho diferenciado) · Q3=B (disponibilidade com
janela) · Q4=A (perda de até 24h) · Q5=A (cadeia de suprimentos completa) · Q6=A (fast-check) ·
Q7=A (manutenção mensal, construindo como se fosse terceiro)

---

## 1. Escala

| ID | Requisito | Alvo | Verificação |
| -- | --------- | ---- | ----------- |
| NFR-01 | Alunos ativos suportados | 1.500 sem reescrita | Teste de carga com massa sintética |
| NFR-02 | Turmas ativas suportadas | 150 | Idem |
| NFR-03 | Unidades suportadas | 10 | Idem |
| NFR-04 | Usuários simultâneos | 20 | Idem |
| NFR-05 | Registros de auditoria | 500 mil sem degradação de consulta | Índice por `alvoTipo` e `alvoId` verificado no plano de execução |

**Origem**: a resposta Q1=C exige prontidão para múltiplas unidades. Isso elevou o alvo de
escala de ~400 para 1.500 alunos, já que uma rede de filiais soma mais alunos que uma unidade
isolada.

**Realidade atual**: a escola tem uma unidade e porte desconhecido, estimado em algumas dezenas
a poucas centenas de alunos. O dimensionamento acima é folga deliberada, não previsão.

---

## 2. Desempenho

Metas diferenciadas por criticidade da tela (Q2=B). Medidas em rede móvel típica (4G), no
percentil 95.

| ID | Tela | Alvo | Justificativa |
| -- | ---- | ---- | ------------- |
| NFR-06 | Tela inicial | < 1s | Porta de entrada de toda sessão |
| NFR-07 | Lista da aula do dia | < 1s | Professor em pé, na quadra, antes do treino |
| NFR-08 | Lançamento de pagamento | < 1s | Fluxo mais curto do produto (RNF-02) |
| NFR-09 | Cadastros e listagens | < 2s | Uso frequente, porém não sob pressão |
| NFR-10 | Relatórios | < 3s | Consultados esporadicamente |
| NFR-11 | Lançamento de pagamento, em toques | ≤ 3 desde a tela inicial | Contagem manual na homologação |

**Verificação**: medição em dispositivo real, com rede limitada, sobre massa de dados no alvo
de escala. Medir com banco vazio não prova nada.

---

## 3. Disponibilidade e continuidade

| ID | Requisito | Alvo | Observação |
| -- | --------- | ---- | ---------- |
| NFR-12 | Disponibilidade em horário de aula | Compromisso informal | **Sem percentual contratado** |
| NFR-13 | Janela de manutenção | Fora do horário de treino | Implantações não ocorrem durante aulas |
| NFR-14 | Perda máxima de dados (RPO) | **24 horas** | ⚠️ Risco aceito — ver seção 8 |
| NFR-15 | Tempo de recuperação (RTO) | 4 horas | Restauração do backup mais recente |
| NFR-16 | Backup | Automático, diário, com retenção mínima de 7 dias | Requisito não negociável (RNF-18) |

**Sobre o NFR-12**: deliberadamente **não** há compromisso formal de percentual. A
disponibilidade depende da Vercel e do provedor de banco, não do desenvolvedor. Assumir esse
compromisso seria vender a garantia de um terceiro e responder por falha fora do próprio
controle.

---

## 4. Segurança

Extensão `security/baseline` ativa em **modo completo**. Estado de cada regra:

| Regra | Estado | Onde é atendida |
| ----- | ------ | --------------- |
| SECURITY-01 Criptografia | ✅ Conforme | Banco gerenciado com criptografia em repouso e TLS obrigatório |
| SECURITY-02 Log de intermediários | ⚪ N/A | Arquitetura serverless gerenciada |
| SECURITY-03 Log de aplicação | ✅ Conforme | RN-04, RN-34 — sem dado sensível em log |
| SECURITY-04 Cabeçalhos HTTP | ✅ Conforme | RNF-13 |
| SECURITY-05 Validação de entrada | ✅ Conforme | RNF-11, Zod no servidor |
| SECURITY-06 Menor privilégio | ⚪ N/A | Sem IAM próprio |
| SECURITY-07 Rede restritiva | ⚪ N/A | Sem VPC sob gestão do projeto |
| SECURITY-08 Controle de acesso | ✅ Conforme | RN-17 a RN-23, RN-51 a RN-55 |
| SECURITY-09 Hardening | ✅ Conforme | RNF-17, erros genéricos |
| SECURITY-10 Cadeia de suprimentos | ✅ **Conforme** *(resolvido aqui — Q5=A)* | Seção 6 |
| SECURITY-11 Design seguro | ⚠️ **Parcial** | Lógica isolada ✅ · **rate limiting pendente** — NFR Design |
| SECURITY-12 Autenticação | ✅ Conforme | RN-01 a RN-16, MFA opcional |
| SECURITY-13 Integridade | ✅ Conforme | RN-28, RN-31 a RN-36 |
| SECURITY-14 Alertas e retenção | ⚠️ **Pendente** | Registro definido; **alertas e retenção de 90 dias** — Infrastructure Design |
| SECURITY-15 Exceções | ✅ Conforme | RN seção 8 |

**Progresso**: das quatro pendências abertas na Requirements Analysis, **duas foram resolvidas
aqui** (SECURITY-10 e PBT-09). Restam SECURITY-11 e SECURITY-14, ambas com estágio de cobrança
definido.

### Privacidade

| ID | Requisito |
| -- | --------- |
| NFR-17 | CPF, telefone e data de nascimento nunca acessíveis ao papel `PROFESSOR` (INV-06) |
| NFR-18 | Nenhum dado operacional acessível fora das unidades do usuário (INV-08) |
| NFR-19 | Consentimento do responsável registrado no ato da matrícula |
| NFR-20 | Retenção de dados pessoais definida e documentada |
| NFR-21 | A escola é a controladora dos dados; o desenvolvedor é operador |

---

## 5. Confiabilidade

| ID | Requisito | Verificação |
| -- | --------- | ----------- |
| NFR-22 | Toda chamada externa tem tratamento explícito de erro | Revisão de código e teste |
| NFR-23 | Falha fecha o acesso, nunca abre | Teste de caminho de erro |
| NFR-24 | Falha ao gravar auditoria aborta a operação (RN-36) | Teste de integração |
| NFR-25 | Operações que gravam múltiplas tabelas ocorrem em transação | Teste de integração |
| NFR-26 | Erro exibido ao usuário é genérico; detalhe apenas no log interno | Revisão de código |

---

## 6. Cadeia de suprimentos *(SECURITY-10 — resolvido)*

| ID | Requisito | Ferramenta |
| -- | --------- | ---------- |
| NFR-27 | Versões fixadas por arquivo de bloqueio versionado | `pnpm-lock.yaml` no repositório |
| NFR-28 | Varredura de vulnerabilidades na integração contínua | Comando de auditoria do gerenciador, falhando em severidade alta |
| NFR-29 | Atualização de dependências acompanhada | Ferramenta automatizada de atualização |
| NFR-30 | SBOM gerado a cada implantação de produção | Formato CycloneDX, versionado junto à release |
| NFR-31 | Sem dependências não utilizadas | Verificação periódica |
| NFR-32 | Origem confiável | Registro oficial apenas |
| NFR-33 | Versões de ferramentas de CI fixadas | Sem referências móveis do tipo `latest` |

---

## 7. Testes

| ID | Requisito | Alvo |
| -- | --------- | ---- |
| NFR-34 | Cobertura de testes unitários | Mínimo de 70% |
| NFR-35 | Cobertura da camada de domínio | **100% das funções puras** |
| NFR-36 | Testes de propriedade | Obrigatórios sobre cálculo monetário, derivação de lista por dia e escopo de unidade |
| NFR-37 | Teste de autorização do professor | Falha se resposta contiver campo fora da allow list |
| NFR-38 | Teste de escopo de unidade | Falha se consulta retornar registro fora das unidades do usuário |
| NFR-39 | Testes end-to-end | Fluxos críticos das quatro unidades |
| NFR-40 | Portão de integração contínua | Lint, tipos e testes unitários antes de qualquer integração |
| NFR-41 | Reprodutibilidade dos testes de propriedade | Semente registrada em toda execução (PBT-08) |

**NFR-35 merece destaque**: a camada de domínio concentra toda a regra de negócio e todo o
cálculo monetário em 34 funções puras. Cobertura parcial ali significa regra de negócio não
testada.

---

## 8. Riscos aceitos

| Risco | Decisão | Registro |
| ----- | ------- | -------- |
| **Perda de até 24h de lançamentos** | Q4=A, contra recomendação de recuperação para ponto no tempo | Numa falha grave, o dono precisará relembrar quais pagamentos recebeu no dia, sem o sistema poder ajudá-lo. Decisão do desenvolvedor, registrada em 31/07/2026 |
| **Multi-unidade não solicitada pelo cliente** | Q1=C, mantida após alerta | Acréscimo de 6 a 10 dias sobre escopo já ampliado. Exige renegociação comercial antes do Code Generation |
| **Recuperação de senha do dono** | Q3 do Functional Design = A | Sem caminho automático. Exige intervenção técnica direta. Combinar explicitamente com o cliente |
| **Sem compromisso formal de disponibilidade** | Q3=B | Aceito conscientemente: a disponibilidade depende de terceiros |

---

## 9. Manutenibilidade

| ID | Requisito |
| -- | --------- |
| NFR-42 | Documentação suficiente para um desenvolvedor terceiro assumir o sistema |
| NFR-43 | Nenhum conhecimento operacional exclusivo do autor |
| NFR-44 | Instruções de build, teste e implantação escritas e verificadas |
| NFR-45 | Migrações de banco versionadas e reversíveis a partir da U2 |

**Sobre o NFR-42 e o NFR-43**: a resposta Q7=A prevê contrato de manutenção mensal, mas os
requisitos foram escritos como se um terceiro fosse assumir. Isso protege o cliente e protege o
desenvolvedor — um sistema que só o autor consegue manter é uma obrigação vitalícia disfarçada
de ativo.

---

## 10. Usabilidade

| ID | Requisito |
| -- | --------- |
| NFR-46 | Mobile-first: toda tela nasce para o celular |
| NFR-47 | Alvo de toque mínimo de 44px |
| NFR-48 | Contraste mínimo AA, inclusive em estados desabilitados e vazios |
| NFR-49 | Interface e mensagens de erro integralmente em português do Brasil |
| NFR-50 | Vocabulário do domínio, nunca de sistema |
| NFR-51 | Com uma única unidade, o conceito de unidade não aparece na interface (RF-58) |
| NFR-52 | Ações destrutivas exigem confirmação com o alvo nomeado |

**NFR-51 é requisito de adoção, não de estética.** A escola tem uma unidade hoje; um recurso
criado para uma segunda hipotética não pode degradar a operação real nem a meta de três toques.
